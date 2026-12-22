import PDFDocument from 'pdfkit';
import { Product } from '../models/Product.js';
import { Item } from '../models/Item.js';
import { Sale } from '../models/Sale.js';
import { AuditLog } from '../models/AuditLog.js';
import { asyncHandler } from '../utils/errors.js';

function csvEscape(v) {
  const s = String(v ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const shopId = req.shopId;
  const days = Math.min(90, Math.max(7, parseInt(req.query.days, 10) || 7));
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const rangeStart = new Date(startOfToday.getTime() - (days - 1) * 24 * 60 * 60 * 1000);

  const [
    products,
    todaySalesAgg,
    salesSeriesAgg,
    topSellersAgg,
    lowStockProducts,
    recentActivity,
    categoryAgg,
  ] = await Promise.all([
    Product.find({ shopId, isArchived: false })
      .select('name brand category inStockCount soldCount costPrice sellingPrice lowStockThreshold')
      .lean(),
    Sale.aggregate([
      { $match: { shopId, status: 'COMPLETED', soldAt: { $gte: startOfToday } } },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$soldPrice' },
          cost: { $sum: '$costPriceSnapshot' },
          count: { $sum: 1 },
        },
      },
    ]),
    Sale.aggregate([
      { $match: { shopId, status: 'COMPLETED', soldAt: { $gte: rangeStart } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$soldAt' } },
          revenue: { $sum: '$soldPrice' },
          units: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Sale.aggregate([
      { $match: { shopId, status: 'COMPLETED', soldAt: { $gte: rangeStart } } },
      {
        $group: {
          _id: '$productId',
          name: { $first: '$productNameSnapshot' },
          unitsSold: { $sum: 1 },
          revenue: { $sum: '$soldPrice' },
        },
      },
      { $sort: { unitsSold: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
    Product.find({
      shopId,
      isArchived: false,
      $expr: { $lte: ['$inStockCount', '$lowStockThreshold'] },
    })
      .sort({ inStockCount: 1 })
      .limit(8)
      .select('name brand category inStockCount lowStockThreshold sellingPrice')
      .lean(),
    AuditLog.find({ shopId })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('actorId', 'name')
      .lean(),
    Product.aggregate([
      { $match: { shopId, isArchived: false } },
      {
        $group: {
          _id: '$category',
          units: { $sum: '$inStockCount' },
          value: { $sum: { $multiply: ['$inStockCount', '$sellingPrice'] } },
        },
      },
      { $sort: { value: -1 } },
      { $limit: 6 },
    ]),
  ]);

  let totalStockUnits = 0;
  let totalStockRetailValue = 0;
  let totalStockCostValue = 0;
  for (const p of products) {
    totalStockUnits += p.inStockCount || 0;
    totalStockRetailValue += (p.inStockCount || 0) * (p.sellingPrice || 0);
    totalStockCostValue += (p.inStockCount || 0) * (p.costPrice || 0);
  }

  // Fill missing days in chart series
  const seriesMap = new Map(salesSeriesAgg.map((d) => [d._id, d]));
  const salesChart = [];
  for (let i = 0; i < days; i += 1) {
    const dt = new Date(rangeStart.getTime() + i * 24 * 60 * 60 * 1000);
    const key = dt.toISOString().slice(0, 10);
    const found = seriesMap.get(key);
    salesChart.push({
      date: key,
      label: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      revenue: found?.revenue || 0,
      units: found?.units || 0,
    });
  }

  const isAdmin = req.auth?.role === 'ADMIN' || req.auth?.role === 'SUPER_ADMIN';
  const todayStats = todaySalesAgg[0] || { revenue: 0, cost: 0, count: 0 };

  if (!isAdmin) {
    // Sellers/Staff must NOT receive revenue details, stock values, or today's sales
    return res.json({
      kpis: {
        totalProducts: products.length,
        totalStockUnits,
        lowStockCount: lowStockProducts.length,
      },
      salesChart: [],
      topSellers: [],
      lowStockProducts,
      categoryBreakdown: categoryAgg.map((c) => ({
        category: c._id || 'General',
        units: c.units,
      })),
      recentActivity,
    });
  }

  res.json({
    kpis: {
      totalProducts: products.length,
      totalStockUnits,
      totalStockRetailValue,
      totalStockCostValue,
      todaySalesCount: todayStats.count,
      todayRevenue: todayStats.revenue,
      todayProfit: todayStats.revenue - todayStats.cost,
      lowStockCount: lowStockProducts.length,
    },
    salesChart,
    topSellers: topSellersAgg,
    lowStockProducts,
    categoryBreakdown: categoryAgg.map((c) => ({
      category: c._id || 'General',
      units: c.units,
      value: c.value,
    })),
    recentActivity,
  });
});

export const getSalesReport = asyncHandler(async (req, res) => {
  const shopId = req.shopId;
  const { from = '', to = '' } = req.query;
  const match = { shopId };
  if (from || to) {
    match.soldAt = {};
    if (from) match.soldAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      match.soldAt.$lte = end;
    }
  }

  const [totals, byMethod, byStatus] = await Promise.all([
    Sale.aggregate([
      { $match: { ...match, status: 'COMPLETED' } },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$soldPrice' },
          cost: { $sum: '$costPriceSnapshot' },
          count: { $sum: 1 },
        },
      },
    ]),
    Sale.aggregate([
      { $match: { ...match, status: 'COMPLETED' } },
      { $group: { _id: '$soldMethod', count: { $sum: 1 }, revenue: { $sum: '$soldPrice' } } },
    ]),
    Sale.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const t = totals[0] || { revenue: 0, cost: 0, count: 0 };
  res.json({
    summary: {
      completedSales: t.count,
      totalRevenue: t.revenue,
      totalCost: t.cost,
      grossProfit: t.revenue - t.cost,
    },
    byMethod,
    byStatus,
  });
});

export const exportInventoryCsv = asyncHandler(async (req, res) => {
  const products = await Product.find({ shopId: req.shopId, isArchived: false }).sort({ name: 1 }).lean();
  const header = ['Name', 'Brand', 'Category', 'Barcode', 'SKU', 'Cost Price', 'Selling Price', 'In Stock', 'Sold', 'Low Stock Threshold'];
  const lines = [
    header.join(','),
    ...products.map((p) =>
      [
        p.name,
        p.brand,
        p.category,
        p.barcode,
        p.sku,
        p.costPrice,
        p.sellingPrice,
        p.inStockCount,
        p.soldCount,
        p.lowStockThreshold,
      ]
        .map(csvEscape)
        .join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="tagtrack-inventory.csv"');
  res.send(lines.join('\n'));
});

export const exportSalesCsv = asyncHandler(async (req, res) => {
  const sales = await Sale.find({ shopId: req.shopId })
    .sort({ soldAt: -1 })
    .populate('soldBy', 'name')
    .lean();

  const header = ['Date', 'Unit Code', 'Product', 'Method', 'Status', 'Sold Price', 'Cost Price', 'Profit', 'Sold By', 'Reason'];
  const lines = [
    header.join(','),
    ...sales.map((s) =>
      [
        new Date(s.soldAt).toISOString(),
        s.uniqueCodeSnapshot,
        s.productNameSnapshot,
        s.soldMethod,
        s.status,
        s.soldPrice,
        s.costPriceSnapshot,
        s.soldPrice - s.costPriceSnapshot,
        s.soldBy?.name || '',
        s.reversalReason || '',
      ]
        .map(csvEscape)
        .join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="tagtrack-sales.csv"');
  res.send(lines.join('\n'));
});

export const exportReportPdf = asyncHandler(async (req, res) => {
  const shop = req.shop;
  const [products, itemsInStock, sales] = await Promise.all([
    Product.find({ shopId: req.shopId, isArchived: false }).lean(),
    Item.countDocuments({ shopId: req.shopId, status: 'IN_STOCK' }),
    Sale.find({ shopId: req.shopId, status: 'COMPLETED' }).sort({ soldAt: -1 }).limit(50).lean(),
  ]);

  const totalRevenue = sales.reduce((s, r) => s + (r.soldPrice || 0), 0);
  const totalCost = sales.reduce((s, r) => s + (r.costPriceSnapshot || 0), 0);
  const stockValue = products.reduce((s, p) => s + (p.inStockCount || 0) * (p.sellingPrice || 0), 0);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="tagtrack-report.pdf"');

  const doc = new PDFDocument({ margin: 48, size: 'A4' });
  doc.pipe(res);

  doc.fontSize(20).text(`TagTrack Inventory Report`, { align: 'left' });
  doc.fontSize(11).fillColor('#555555').text(`Shop: ${shop?.name || 'TagTrack Shop'} | Generated: ${new Date().toLocaleString()}`);
  doc.moveDown(1.2);

  doc.fillColor('#111111').fontSize(13).text('Summary');
  doc.moveDown(0.3);
  doc.fontSize(10).text(`Catalog Products: ${products.length}`);
  doc.text(`Physical Units In Stock: ${itemsInStock}`);
  doc.text(`Estimated Stock Retail Value: ${shop?.currency || 'INR'} ${stockValue.toFixed(2)}`);
  doc.text(`Completed Sales (recent 50): ${sales.length}`);
  doc.text(`Sales Revenue: ${shop?.currency || 'INR'} ${totalRevenue.toFixed(2)}`);
  doc.text(`Gross Profit: ${shop?.currency || 'INR'} ${(totalRevenue - totalCost).toFixed(2)}`);
  doc.moveDown(1.2);

  doc.fontSize(13).text('Recent Completed Sales');
  doc.moveDown(0.4);
  doc.fontSize(9);
  for (const s of sales.slice(0, 25)) {
    doc.text(
      `${new Date(s.soldAt).toISOString().slice(0, 10)}  |  ${s.uniqueCodeSnapshot}  |  ${s.productNameSnapshot.slice(0, 32)}  |  ${s.soldMethod}  |  ${shop?.currency || 'INR'} ${s.soldPrice}`
    );
  }

  doc.end();
});
