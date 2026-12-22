import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureDefaultPlans } from './services/subscriptionHelper.js';

async function bootstrap() {
  try {
    await connectDB();
    await ensureDefaultPlans();
    const app = createApp();
    const server = app.listen(env.PORT, () => {
      console.log(`[TagTrack API] Listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    });

    const shutdown = async (signal) => {
      console.log(`[TagTrack API] ${signal} received, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('[TagTrack API] Failed to start:', err.message);
    process.exit(1);
  }
}

bootstrap();
