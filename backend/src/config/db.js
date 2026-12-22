import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB(uri = env.MONGO_URI) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    autoIndex: env.NODE_ENV !== 'production',
  });
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
