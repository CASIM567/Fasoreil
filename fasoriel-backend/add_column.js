require('dotenv').config({ path: 'c:/Users/USER/Documents/fasoriel-platform/fasoriel-backend/.env' });
const { createClient } = require('@supabase/supabase-js');

// This usually doesn't work via JS client unless rpc is set up, 
// but sometimes people have an 'exec_sql' rpc for dev.
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function addColumn() {
  // Try to use a known hack if exists, or just explain if it fails
  console.log('Attempting to add column via RPC if available...');
  const { data, error } = await supabase.rpc('exec_sql', { sql: 'ALTER TABLE interventions ADD COLUMN IF NOT EXISTS chat_history JSONB DEFAULT \'[]\'::jsonb;' });
  
  if (error) {
    console.error('RPC exec_sql failed (normal if not configured):', error.message);
    console.log('I will use the "notes" column for both reports and a simple chat structure if needed, or ask user.');
  } else {
    console.log('Column added successfully!');
  }
}
addColumn();
