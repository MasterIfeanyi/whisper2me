import { MongoClient } from "mongodb";

const DEFAULT_DB_NAME = "whisper2me";
const COLLECTION_NAME = "whispers";

const getMongoConfig = () => {
  const uri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    process.env.MONGODB_URL;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not configured. Add it to .env.local to connect to MongoDB Atlas."
    );
  }

  return {
    uri,
    dbName: process.env.MONGODB_DB || DEFAULT_DB_NAME,
  };
};

const getClientPromise = () => {
  if (!globalThis.__whisperMongoClientPromise) {
    const { uri } = getMongoConfig();
    const client = new MongoClient(uri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 5000,
    });
    globalThis.__whisperMongoClientPromise = client.connect();
  }
  return globalThis.__whisperMongoClientPromise;
};

const ensureIndexes = async (collection) => {
  if (!globalThis.__whisperMongoIndexesPromise) {
    globalThis.__whisperMongoIndexesPromise = Promise.all([
      collection.createIndex({ status: 1, randKey: 1 }),
      collection.createIndex({ status: 1, senderId: 1 }),
      collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((error) => {
      globalThis.__whisperMongoIndexesPromise = null;
      throw error;
    });
  }
  await globalThis.__whisperMongoIndexesPromise;
};

/**
 * Returns the initialized MongoDB whispers collection with indexes ensured.
 */
export const getWhispersCollection = async () => {
  const { dbName } = getMongoConfig();
  const client = await getClientPromise();
  const collection = client.db(dbName).collection(COLLECTION_NAME);
  await ensureIndexes(collection);
  return collection;
};
