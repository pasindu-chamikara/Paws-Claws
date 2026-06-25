const dns = require('dns');
const fs = require('fs');
const { MongoClient } = require('mongodb');

const localDnsServers = dns.getServers();
if (localDnsServers.some((server) => server === '127.0.0.1' || server === '::1')) {
  dns.setServers(['1.1.1.1', '8.8.8.8']);
  console.warn('[check-copy] Overriding local DNS servers to public resolvers for Atlas');
}

async function main() {
  const env = fs.readFileSync('.env.local', 'utf8');
  const sourceMatch = env.match(/SOURCE_DATABASE_URL="([^"]+)"/);
  const targetMatch = env.match(/DATABASE_URL="([^"]+)"/);

  if (!sourceMatch || !targetMatch) {
    console.error('SOURCE_DATABASE_URL and DATABASE_URL must be set in .env.local');
    process.exit(1);
  }

  const sourceUri = sourceMatch[1];
  const targetUri = targetMatch[1];

  const sourceClient = new MongoClient(sourceUri, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });
  const targetClient = new MongoClient(targetUri, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });

  try {
    await sourceClient.connect();
    await targetClient.connect();

    const sourceDb = sourceClient.db();
    const targetDb = targetClient.db();

    const collections = await sourceDb.listCollections().toArray();
    console.log('collections found:', collections.map((c) => c.name).join(', '));

    for (const { name } of collections) {
      const sourceCount = await sourceDb.collection(name).countDocuments();
      const targetCount = await targetDb.collection(name).countDocuments();
      console.log(`${name}: source=${sourceCount}, target=${targetCount}`);
    }
  } catch (error) {
    console.error('Error checking copy status:', error.message || error);
    process.exit(1);
  } finally {
    await sourceClient.close().catch(() => undefined);
    await targetClient.close().catch(() => undefined);
  }
}

main();
