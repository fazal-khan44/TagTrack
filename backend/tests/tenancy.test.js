import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createShopFixture, startTestEnv, stopTestEnv } from './setup.js';

describe('Multi-tenant Isolation & RBAC', () => {
  let app;
  let shopA;
  let shopB;
  let shopAProductId;
  let shopAItemCode;

  before(async () => {
    app = await startTestEnv();
    shopA = await createShopFixture({ name: 'Shop Alpha', emailPrefix: 'alpha' });
    shopB = await createShopFixture({ name: 'Shop Beta', emailPrefix: 'beta' });

    const createRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${shopA.adminToken}`)
      .send({
        name: 'Alpha Secret Widget',
        sellingPrice: 500,
        costPrice: 300,
        quantity: 2,
      });
    assert.equal(createRes.status, 201);
    shopAProductId = createRes.body.product._id;
    shopAItemCode = createRes.body.items[0].uniqueCode;
  });

  after(async () => {
    await stopTestEnv();
  });

  it('prevents Shop B from seeing Shop A products in list', async () => {
    const res = await request(app)
      .get('/api/v1/products')
      .set('Authorization', `Bearer ${shopB.adminToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.products.length, 0);
  });

  it('prevents Shop B from fetching Shop A product detail or QR item', async () => {
    const prodRes = await request(app)
      .get(`/api/v1/products/${shopAProductId}`)
      .set('Authorization', `Bearer ${shopB.adminToken}`);
    assert.equal(prodRes.status, 404);

    const itemRes = await request(app)
      .get(`/api/v1/items/code/${shopAItemCode}`)
      .set('Authorization', `Bearer ${shopB.adminToken}`);
    assert.equal(itemRes.status, 404);
  });

  it('prevents Shop B from selling Shop A physical unit', async () => {
    const res = await request(app)
      .post('/api/v1/sales/sell')
      .set('Authorization', `Bearer ${shopB.adminToken}`)
      .send({ uniqueCode: shopAItemCode });
    assert.equal(res.status, 404);
  });

  it('blocks STAFF from creating products, selling directly, or viewing revenue KPIs', async () => {
    const createProd = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${shopA.staffToken}`)
      .send({ name: 'Sneaky Item', sellingPrice: 100, quantity: 1 });
    assert.equal(createProd.status, 403);

    const directSell = await request(app)
      .post('/api/v1/sales/sell')
      .set('Authorization', `Bearer ${shopA.staffToken}`)
      .send({ uniqueCode: shopAItemCode });
    assert.equal(directSell.status, 403);

    const dash = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${shopA.staffToken}`);
    assert.equal(dash.status, 200);
    assert.equal(dash.body.kpis.totalStockRetailValue, undefined);
    assert.equal(dash.body.kpis.todayRevenue, undefined);
    assert.equal(dash.body.salesChart.length, 0);
  });

  it('blocks non-Super-Admin from accessing /api/v1/admin/overview', async () => {
    const res = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${shopA.adminToken}`);
    assert.equal(res.status, 403);
  });
});
