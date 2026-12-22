import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureDefaultPlans } from './services/subscriptionHelper.js';

/**
 * Zero-config local dev server using an in-memory MongoDB instance.
 * Great for trying TagTrack immediately without installing MongoDB or creating an Atlas account.
 * Note: Data resets when this process stops. For persistence, set MONGO_URI and run `npm run dev`.
 */
async function startDevServer() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri('tagtrack');

  await connectDB(uri);
  await ensureDefaultPlans();

  const app = createApp();
  const server = app.listen(env.PORT, '127.0.0.1', () => {
    console.log(`[TagTrack Dev API] In-memory MongoDB ready`);
    console.log(`[TagTrack Dev API] Listening on http://127.0.0.1:${env.PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDB();
      await mongod.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startDevServer().catch((err) => {
  console.error('[TagTrack Dev API] Failed:', err);
  process.exit(1);
});
