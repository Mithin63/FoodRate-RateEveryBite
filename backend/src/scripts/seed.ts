import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { runSeed } from './seedData.js';

async function main() {
  const clear = process.argv.includes('--reset');
  await connectDatabase();
  await runSeed(clear);
  await disconnectDatabase();
}

main().catch((err) => {
  console.error('[Seed Failed]', err);
  process.exit(1);
});
