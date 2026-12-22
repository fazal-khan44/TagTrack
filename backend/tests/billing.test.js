import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createShopFixture, startTestEnv, stopTestEnv } from './setup.js';
import { Subscription } from '../src/models/Subscription.js';
import { WebhookEvent } from '../src/models/WebhookEvent.js';

describe('Subscriptions, Expiry Read-Only, CSV Limits & Webhook Idempotency', () => {
  let app;
  let expiredShop;
  let starterShop;
  let proShop;

  before(async () => {
    app = await startTestEnv();
    expiredShop = await createShopFixture({ name: 'Expired Shop', planCode: 'STARTER', emailPrefix: 'exp', expired: true });
    starterShop = await createShopFixture({ name: 'Starter Shop', planCode: 'STARTER', emailPrefix: 'str' });
    proShop = await createShopFixture({ name: 'Pro Shop', planCode: 'PRO', emailPrefix: 'pro' });
  });

  after(async () => {
    await stopTestEnv();
  });

  it('blocks writes with 402 on expired subscription but allows read & CSV/PDF exports', async () => {
    const writeRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${expiredShop.adminToken}`)
      .send({ name: 'Blocked Item', sellingPrice: 100, quantity: 1 });
    assert.equal(writeRes.status, 402);
    assert.equal(writeRes.body.error.code, 'SUBSCRIPTION_EXPIRED');

    const readRes = await request(app)
      .get('/api/v1/products')
      .set('Authorization', `Bearer ${expiredShop.adminToken}`);
    assert.equal(readRes.status, 200);

    const csvRes = await request(app)
      .get('/api/v1/dashboard/exports/inventory.csv')
      .set('Authorization', `Bearer ${expiredShop.adminToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
  });

  it('enforces per-row CSV unit limits by plan (Starter 50, Pro 1000)', async () => {
    const starterFail = await request(app)
      .post('/api/v1/products/import-csv')
      .set('Authorization', `Bearer ${starterShop.adminToken}`)
      .send({ rows: [{ name: 'Bulk Box', sellingPrice: 10, quantity: 60 }] });
    assert.equal(starterFail.status, 402);
    assert.equal(starterFail.body.error.code, 'CSV_ROW_LIMIT_REACHED');

    const proOk = await request(app)
      .post('/api/v1/products/import-csv')
      .set('Authorization', `Bearer ${proShop.adminToken}`)
      .send({ rows: [{ name: 'Pro Bulk Box', sellingPrice: 10, quantity: 250 }] });
    assert.equal(proOk.status, 201);
    assert.equal(proOk.body.unitsMinted, 250);
  });

  it('processes Razorpay webhook idempotently on duplicate eventId', async () => {
    const rzpSubId = 'sub_idem_test_123';
    await Subscription.updateOne(
      { shopId: starterShop.shop._id },
      { $set: { razorpaySubscriptionId: rzpSubId } }
    );

    const payload = {
      event: 'subscription.charged',
      payload: {
        subscription: { entity: { id: rzpSubId } },
        payment: { entity: { id: 'pay_idem_999', amount: 99900 } },
      },
    };

    const first = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('x-razorpay-event-id', 'evt_unique_001')
      .send(payload);
    assert.equal(first.status, 200);
    assert.equal(first.body.status, 'PROCESSED');

    const second = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('x-razorpay-event-id', 'evt_unique_001')
      .send(payload);
    assert.equal(second.status, 200);
    assert.equal(second.body.idempotent, true);

    const eventCount = await WebhookEvent.countDocuments({ eventId: 'evt_unique_001' });
    assert.equal(eventCount, 1);
  });
});
