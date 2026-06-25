import dns from "dns";
import { MongoClient } from "mongodb";

const primaryMongoUri = process.env.DATABASE_URL;
const fallbackMongoUri = process.env.DATABASE_URL_DIRECT;

if (!primaryMongoUri && !fallbackMongoUri) {
  throw new Error("DATABASE_URL or DATABASE_URL_DIRECT is not set");
}

// Unconditionally override DNS servers to public resolvers to fix SRV lookups on Windows
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const defaultMongoOptions = {
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000,
};

const globalForMongo = globalThis as unknown as {
  mongoClientPromise?: Promise<MongoClient>;
};

async function connectMongoClient(): Promise<MongoClient> {
  if (primaryMongoUri) {
    const client = new MongoClient(primaryMongoUri, defaultMongoOptions);
    try {
      await client.connect();
      return client;
    } catch (error) {
      await client.close().catch(() => undefined);
      console.error("[mongodb] primary DATABASE_URL connection failed:", (error as Error).message);
    }
  }

  if (fallbackMongoUri) {
    const fallbackClient = new MongoClient(fallbackMongoUri, {
      ...defaultMongoOptions,
      tls: true,
    });
    try {
      await fallbackClient.connect();
      return fallbackClient;
    } catch (error) {
      await fallbackClient.close().catch(() => undefined);
      console.error("[mongodb] fallback DATABASE_URL_DIRECT connection failed:", (error as Error).message);
      throw error;
    }
  }

  throw new Error("Unable to connect to MongoDB with provided connection strings.");
}

const mongoClientPromise = globalForMongo.mongoClientPromise ?? connectMongoClient();

if (process.env.NODE_ENV !== "production") {
  globalForMongo.mongoClientPromise = mongoClientPromise;
}

export async function getDb() {
  const connectedClient = await mongoClientPromise;
  return connectedClient.db();
}