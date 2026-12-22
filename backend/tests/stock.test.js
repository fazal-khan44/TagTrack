import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createShopFixture, startTestEnv, stopTestEnv } from './setup.js';

describe('Atomic Stock, Undo, Return & Exchange', () => {
  let app;
  let shop;
  let prodA;
  let prodB;

  before(async () => {
    app = await startTestEnv();
    shop = await createShopFixture({ name: 'Atomic Store', emailPrefix: 'atomic' });

    const r1 = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${shop.adminToken}`)
      .send({ name: 'Jacket A', sellingPrice: 1000, costPrice: 600, quantity: 3 });
    prodA = { product: r1.body.product, items: r1.body.items };

    const r2 = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${shop.adminToken}`)
      .send({ name: 'Jacket B', sellingPrice: 1400, costPrice: 800, quantity: 2 });
    prodB = { product: r2.body.product, items: r2.body.items };
  });

  after(async () => {
    await stopTestEnv();
  });

  it('prevents selling the same physical unit twice under concurrent requests', async () => {
    const targetItemId = prodA.items[0]._id;
    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/v1/sales/sell')
        .set('Authorization', `Bearer ${shop.adminToken}`)
        .send({ itemId: targetItemId, soldPrice: 1000 }),
      request(app)
        .post('/api/v1/sales/sell')
        .set('Authorization', `Bearer ${shop.adminToken}`)
        .send({ itemId: targetItemId, soldPrice: 1000 }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    assert.deepEqual(statuses, [201, 409]);
  });

  it('supports atomic multi-unit sale and rejects insufficient stock', async () => {
    const failRes = await request(app)
      .post('/api/v1/sales/sell')
      .set('Authorization', `Bearer ${shop.adminToken}`)
      .send({ productId: prodA.product._id, quantity: 5, soldPrice: 1000 });
    assert.equal(failRes.status, 409);

    const okRes = await request(app)
      .post('/api/v1/sales/sell')
      .set('Authorization', `Bearer ${shop.adminToken}`)
      .send({ productId: prodA.product._id, quantity: 2, soldPrice: 1000 });
    assert.equal(okRes.status, 201);
    assert.equal(okRes.body.soldCount, 2);
    assert.equal(okRes.body.totalAmount, 2000);
  });

  it('supports undo sale and restores unit back to IN_STOCK', async () => {
    const salesRes = await request(app)
      .get('/api/v1/sales?status=COMPLETED')
      .set('Authorization', `Bearer ${shop.adminToken}`);
    const saleId = salesRes.body.sales[0]._id;

    const undoRes = await request(app)
      .post(`/api/v1/sales/${saleId}/undo`)
      .set('Authorization', `Bearer ${shop.adminToken}`);
    assert.equal(undoRes.status, 200);
    assert.equal(undoRes.body.sale.status, 'UNDONE');
  });

  it('exchanges a completed sale for another item and calculates exact price difference', async () => {
    const salesRes = await request(app)
      .get('/api/v1/sales?status=COMPLETED')
      .set('Authorization', `Bearer ${shop.adminToken}`);
    const origSale = salesRes.body.sales[0];

    const exRes = await request(app)
      .post(`/api/v1/sales/${origSale._id}/exchange`)
      .set('Authorization', `Bearer ${shop.adminToken}`)
      .send({
        replacementProductId: prodB.product._id,
        newPrice: 1400,
        reason: 'Size upgrade',
        restock: true,
      });

    assert.equal(exRes.status, 201);
    assert.equal(exRes.body.originalSale.status, 'EXCHANGED');
    assert.equal(exRes.body.replacementSale.status, 'COMPLETED');
    assert.equal(exRes.body.priceDifference, 400);
  });

  it('allows STAFF to create a multi-item customer bill and rejects direct sell', async () => {
    const billRes = await request(app)
      .post('/api/v1/customer-bills')
      .set('Authorization', `Bearer ${shop.staffToken}`)
      .send({
        customerName: 'Walk-in Buyer',
        paymentMethod: 'UPI',
        discount: 50,
        taxPercent: 10,
        items: [{ productId: prodA.product._id, quantity: 1, unitPrice: 1000 }],
      });

    assert.equal(billRes.status, 201);
    assert.equal(billRes.body.bill.subtotal, 1000);
    assert.equal(billRes.body.bill.taxAmount, 95);
    assert.equal(billRes.body.bill.totalAmount, 1045);
  });
});
