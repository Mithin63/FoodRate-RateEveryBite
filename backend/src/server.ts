import { createApp } from './app.js';
import { connectDatabase, isUsingInMemoryDb } from './config/db.js';
import { env } from './config/env.js';
import { Restaurant } from './models/Restaurant.js';
import { runSeed } from './scripts/seedData.js';

async function bootstrap() {
  await connectDatabase();

  // Auto-seed on initial startup if empty (essential for in-memory fallback and instant first run)
  if (env.autoSeedIfEmpty || isUsingInMemoryDb()) {
    const count = await Restaurant.countDocuments();
    if (count === 0) {
      await runSeed(false);
    }
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[API] FoodRate backend listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Fatal Startup Error]', err);
  process.exit(1);
});
