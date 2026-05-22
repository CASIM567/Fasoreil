require('dotenv').config();
const { Client } = require('pg');

const client = new Client({ connectionString: process.env.DATABASE_URL });

client.connect().then(() => {
  return client.query(`
    ALTER TABLE services ADD COLUMN IF NOT EXISTS image_url TEXT;
    ALTER TABLE services ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '[]'::jsonb;
  `);
}).then(() => {
  console.log('Columns added successfully');
  client.end();
}).catch(e => {
  console.error('Error:', e);
  client.end();
});
