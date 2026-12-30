import dotenv from 'dotenv';
import { randomBytes } from 'node:crypto';

dotenv.config();
const production = process.env.NODE_ENV === 'production' || !!process.env.RENDER;
function setting(key: string, local: string): string {
  const value = process.env[key]?.trim();
  if (!value && production) throw new Error('Missing required setting: ' + key);
  return value || local;
}

export const config = {
  port: Number(process.env.PORT || 8000),
  mongoUri: setting('MONGODB_URI', 'mongodb://127.0.0.1:27017'),
  dbName: process.env.DB_NAME?.trim() || 'nexusflow',
  jwtSecret: setting('JWT_SECRET', randomBytes(48).toString('hex')),
  jwtExpiresIn: '7d',
  nodeEnv: process.env.NODE_ENV || 'development',
  production,
  corsOrigins: setting('CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',').map(origin => new URL(origin.trim()).origin),
  simulatorIntervalMs: Math.max(1000, Number(process.env.SIMULATOR_INTERVAL_MS) || 2500),
};
