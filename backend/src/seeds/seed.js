import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Shop } from '../models/Shop.js';
import { User } from '../models/User.js';
import { Plan } from '../models/Plan.js';
import { Subscription } from '../models/Subscription.js';
import { Product } from '../models/Product.js';
import { Item } from '../models/Item.js';
import { Sale } from '../models/Sale.js';
import { TrialClaim } from '../models/TrialClaim.js';
import { ensureDefaultPlans } from '../services/subscriptionHelper.js';
import { mintItemDocs } from '../services/qr.service.js';
import { sha256 } from '../utils/crypto.js';

/**
 * Idempotent seed script for TagTrack.
 * Run with: npm run seed --prefix backend
 */
async function seed() {
  await connectDB(env.MONGO_URI);
  await ensureDefaultPlans();

  const superEmail = 'superadmin@tagtrack.app';
  let superAdmin = await User.findOne({ email: superEmail });
  if (!superAdmin) {
    superAdmin = await User.create({
      shopId: null,
      name: 'TagTrack Super Admin',
      email: superEmail,
      passwordHash: await bcrypt.hash('SuperAdmin@123', 12),
      role: 'SUPER_ADMIN',
      isEmailVerified: true,
      isActive: true,
    });
    console.log('Created Super Admin:', superEmail);
  }

  // Demo shop
  let shop = await Shop.findOne({ slug: 'demo-mart' });
  if (!shop) {
    shop = await Shop.create({
      name: 'Demo Mart',
      slug: 'demo-mart',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      phone: '+91 98765 00001',
      address: '42 MG Road, Bengaluru',
      lowStockDefault: 3,
      settings: { qrLabelSize: 'medium', defaultTheme: 'light', taxPercent: 5 },
    });
    console.log('Created Demo Shop:', shop.name);
  }

  const adminEmail = 'owner@demomart.app';
  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      shopId: shop._id,
      name: 'Aarav Mehta',
      email: adminEmail,
      phone: '+919876500001',
      passwordHash: await bcrypt.hash('Owner@1234', 12),
      role: 'ADMIN',
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
    });
    shop.ownerId = adminUser._id;
    await shop.save();
    console.log('Created Demo Admin:', adminEmail);
  }

  const staffEmail = 'cashier@demomart.app';
  let staffUser = await User.findOne({ email: staffEmail });
  if (!staffUser) {
    staffUser = await User.create({
      shopId: shop._id,
      name: 'Riya Sharma',
      email: staffEmail,
      phone: '+919876500002',
      passwordHash: await bcrypt.hash('Staff@1234', 12),
      role: 'STAFF',
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
    });
    console.log('Created Demo Staff:', staffEmail);
  }

  const growthPlan = await Plan.findOne({ code: 'GROWTH' });
  let sub = await Subscription.findOne({ shopId: shop._id });
  if (!sub && growthPlan) {
    sub = await Subscription.create({
      shopId: shop._id,
      planId: growthPlan._id,
      interval: 'MONTHLY',
      status: 'ACTIVE',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      usage: { itemsCount: 0, aiScansUsed: 4, usagePeriodKey: new Date().toISOString().slice(0, 7) },
    });
  }

  await TrialClaim.updateOne(
    { emailHash: sha256(adminEmail) },
    { $setOnInsert: { emailHash: sha256(adminEmail), shopId: shop._id } },
    { upsert: true }
  );

  // Sample Products + Physical Units
  const existingProducts = await Product.countDocuments({ shopId: shop._id });
  if (existingProducts === 0) {
    const sampleProducts = [
      {
        name: 'Sony WH-1000XM5 Headphones',
        brand: 'Sony',
        category: 'Electronics',
        barcode: '4548736132566',
        sku: 'SNY-XM5-BLK',
        costPrice: 18500,
        sellingPrice: 24990,
        lowStockThreshold: 2,
        qty: 5,
        source: 'AI',
      },
      {
        name: 'Classic Running Sneakers',
        brand: 'Nike',
        category: 'Footwear',
        barcode: '0194500123456',
        sku: 'NKE-RUN-9',
        costPrice: 3200,
        sellingPrice: 4999,
        lowStockThreshold: 3,
        qty: 6,
        source: 'BARCODE',
      },
      {
        name: 'Insulated Steel Bottle 750ml',
        brand: 'Milton',
        category: 'Lifestyle',
        barcode: '8902072001234',
        sku: 'MLT-750-SL',
        costPrice: 450,
        sellingPrice: 799,
        lowStockThreshold: 4,
        qty: 3, // intentionally low stock
        source: 'MANUAL',
      },
    ];

    let totalMinted = 0;
    for (const sp of sampleProducts) {
      const { qty, ...fields } = sp;
      const product = await Product.create({
        ...fields,
        shopId: shop._id,
        inStockCount: qty,
        soldCount: 0,
      });
      const itemDocs = mintItemDocs({
        shopId: shop._id,
        product,
        quantity: qty,
        userId: adminUser._id,
      });
      const inserted = await Item.insertMany(itemDocs);
      totalMinted += inserted.length;

      // Record 1 sample sale on the first product so charts have data
      if (sp.sku === 'NKE-RUN-9' && inserted[0]) {
        const soldUnit = inserted[0];
        soldUnit.status = 'SOLD';
        soldUnit.soldAt = new Date();
        soldUnit.soldBy = adminUser._id;
        await soldUnit.save();

        const sale = await Sale.create({
          shopId: shop._id,
          itemId: soldUnit._id,
          productId: product._id,
          productNameSnapshot: product.name,
          uniqueCodeSnapshot: soldUnit.uniqueCode,
          soldPrice: product.sellingPrice,
          costPriceSnapshot: product.costPrice,
          soldMethod: 'QR',
          soldBy: adminUser._id,
          soldAt: new Date(),
          status: 'COMPLETED',
        });
        soldUnit.activeSaleId = sale._id;
        await soldUnit.save();

        product.inStockCount -= 1;
        product.soldCount += 1;
        await product.save();
      }
    }

    if (sub) {
      sub.usage.itemsCount = totalMinted;
      await sub.save();
    }
    console.log(`Seeded ${sampleProducts.length} products and ${totalMinted} physical QR units.`);
  } else {
    console.log('Demo products already exist — skipping product seed.');
  }

  console.log('\n--- Seed Credentials ---');
  console.log('Super Admin : superadmin@tagtrack.app / SuperAdmin@123');
  console.log('Demo Admin  : owner@demomart.app / Owner@1234');
  console.log('Demo Staff  : cashier@demomart.app / Staff@1234');

  await disconnectDB();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
