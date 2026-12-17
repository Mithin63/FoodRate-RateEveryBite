import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  allowInMemoryDb: process.env.ALLOW_IN_MEMORY_DB !== 'false',
  autoSeedIfEmpty: process.env.AUTO_SEED_IF_EMPTY !== 'false',
  jwtSecret:
    process.env.JWT_SECRET?.trim() ||
    'foodrate_fallback_secret_only_for_local_dev',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || '',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
