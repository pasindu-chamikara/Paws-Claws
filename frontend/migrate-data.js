const { MongoClient } = require('mongodb');
const fs = require('fs');
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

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
    console.log('Collections to copy:', collections.map((c) => c.name).join(', '));

    for (const collectionInfo of collections) {
      const name = collectionInfo.name;
      console.log(`\nCopying collection: ${name}`);

      const sourceColl = sourceDb.collection(name);
      const targetColl = targetDb.collection(name);

      const docs = await sourceColl.find().toArray();
      if (docs.length === 0) {
        console.log(`  - no documents, skipping`);
        continue;
      }

      if (await targetColl.countDocuments() > 0) {
        console.log(`  - target collection already has documents, skipping insert`);
        continue;
      }

      const insertResult = await targetColl.insertMany(docs, { ordered: false });
      console.log(`  - inserted ${insertResult.insertedCount} documents into ${name}`);
    }

    console.log('\nMigration complete.');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    await sourceClient.close().catch(() => undefined);
    await targetClient.close().catch(() => undefined);
  }
}

main();
