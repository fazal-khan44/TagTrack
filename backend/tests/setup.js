import { MongoMemoryServer } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { Shop } from '../src/models/Shop.js';
import { User } from '../src/models/User.js';
import { Plan } from '../src/models/Plan.js';
import { Subscription } from '../src/models/Subscription.js';
import { ensureDefaultPlans } from '../src/services/subscriptionHelper.js';
import { signAccessToken } from '../src/utils/crypto.js';

let mongod;

export async function startTestEnv() {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri('tagtrack_test'));
  await ensureDefaultPlans();
  const app = createApp();
  return app;
}

export async function stopTestEnv() {
  await disconnectDB();
  if (mongod) await mongod.stop();
}

export async function createShopFixture({ name, planCode = 'PRO', emailPrefix = 'shop', expired = false }) {
  const shop = await Shop.create({
    name,
    slug: `${emailPrefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    currency: 'INR',
  });

  const admin = await User.create({
    shopId: shop._id,
    name: `${name} Owner`,
    email: `${emailPrefix}-admin-${Date.now()}-${Math.floor(Math.random() * 1000)}@test.com`,
    passwordHash: await bcrypt.hash('StrongPass@123', 6),
    role: 'ADMIN',
    isEmailVerified: true,
    isActive: true,
  });

  const staff = await User.create({
    shopId: shop._id,
    name: `${name} Staff`,
    email: `${emailPrefix}-staff-${Date.now()}-${Math.floor(Math.random() * 1000)}@test.com`,
    passwordHash: await bcrypt.hash('StrongPass@123', 6),
    role: 'STAFF',
    isEmailVerified: true,
    isActive: true,
  });

  shop.ownerId = admin._id;
  await shop.save();

  const plan = await Plan.findOne({ code: planCode });
  const endDate = expired
    ? new Date(Date.now() - 24 * 60 * 60 * 1000)
    : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const subscription = await Subscription.create({
    shopId: shop._id,
    planId: plan._id,
    interval: planCode === 'TRIAL' ? 'TRIAL' : 'MONTHLY',
    status: expired ? 'EXPIRED' : planCode === 'TRIAL' ? 'TRIALING' : 'ACTIVE',
    trialEndsAt: endDate,
    currentPeriodStart: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    currentPeriodEnd: endDate,
    usage: { itemsCount: 0, aiScansUsed: 0, usagePeriodKey: new Date().toISOString().slice(0, 7) },
  });

  return {
    shop,
    admin,
    staff,
    subscription,
    adminToken: signAccessToken(admin),
    staffToken: signAccessToken(staff),
  };
}
