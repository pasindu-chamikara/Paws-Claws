const fs = require('fs');
const { MongoClient } = require('mongodb');

const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL="([^"]+)"/);
if (!match) {
  console.error('NO DATABASE_URL found in .env.local');
  process.exit(1);
}
const uri = match[1];
const client = new MongoClient(uri);

client.connect()
  .then(() => client.db().admin().ping())
  .then((res) => {
    console.log('CONNECTED', JSON.stringify(res));
    return client.close();
  })
  .catch((err) => {
    console.error('ERROR', err.message);
    process.exit(1);
  });
