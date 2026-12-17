import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer: MongoMemoryServer | null = null;
let usingInMemory = false;

export function isUsingInMemoryDb(): boolean {
  return usingInMemory;
}

export async function connectDatabase(forceInMemory = false): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  let uri = forceInMemory ? '' : env.mongodbUri;

  if (!uri) {
    if (!env.allowInMemoryDb && !forceInMemory) {
      throw new Error(
        'MONGODB_URI is not set and ALLOW_IN_MEMORY_DB is false.'
      );
    }
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    usingInMemory = true;
    console.warn(
      '[DB] MONGODB_URI not configured. Running on local embedded MongoDB instance. Set MONGODB_URI in backend/.env to connect to MongoDB Atlas.'
    );
  } else {
    usingInMemory = false;
  }

  await mongoose.connect(uri, {
    dbName: usingInMemory ? 'foodrate' : undefined,
  });

  console.log(
    `[DB] Connected to MongoDB (${usingInMemory ? 'local embedded instance' : 'MongoDB Atlas / external'})`
  );
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
