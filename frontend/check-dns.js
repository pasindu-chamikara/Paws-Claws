const dns = require('dns').promises;
const { MongoClient } = require('mongodb');
const fs = require('fs');

(async () => {
  try {
    const env = fs.readFileSync('.env.local', 'utf8');
    const match = env.match(/DATABASE_URL="([^"]+)"/);
    if (!match) {
      console.error('NO DATABASE_URL found');
      process.exit(1);
    }
    const uri = match[1];
    const url = new URL(uri);
    const host = url.hostname;
    console.log('HOST:', host);
    try {
      const srv = await dns.resolveSrv(`_mongodb._tcp.${host}`);
      console.log('SRV records:', srv);
      for (const rec of srv) {
        try {
          const a = await dns.resolve4(rec.name);
          console.log('A records for', rec.name, a);
        } catch (err) {
          console.error('A lookup failed for', rec.name, err.message);
        }
      }
    } catch (err) {
      console.error('SRV lookup failed:', err.message);
    }
    try {
      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
      await client.connect();
      console.log('MONGO CONNECT OK');
      const ping = await client.db().admin().ping();
      console.log('PING OK', ping);
      await client.close();
    } catch (err) {
      console.error('MONGO CONNECT ERROR:', err.message);
      console.error(err);
      process.exit(1);
    }
  } catch (err) {
    console.error('ERROR', err.message);
    process.exit(1);
  }
})();
