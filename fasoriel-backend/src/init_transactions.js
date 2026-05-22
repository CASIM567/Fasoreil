const { Client } = require('pg');
require('dotenv').config({ path: '../.env' });

async function initDB() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.error('DATABASE_URL is missing in .env');
    process.exit(1);
  }

  const client = new Client({ connectionString });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL');

    const createTransactionsTable = `
      CREATE TABLE IF NOT EXISTS transactions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        devis_id TEXT REFERENCES devis(id) ON DELETE CASCADE,
        cinetpay_id TEXT,
        montant NUMERIC NOT NULL,
        telephone TEXT NOT NULL,
        statut TEXT DEFAULT 'en_attente',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;
    
    await client.query(createTransactionsTable);
    console.log('Table transactions created or already exists.');
    
  } catch (err) {
    console.error('Error creating table:', err);
  } finally {
    await client.end();
  }
}

initDB();
