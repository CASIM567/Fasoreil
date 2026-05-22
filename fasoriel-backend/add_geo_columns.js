require('dotenv').config({ path: 'c:/Users/USER/Documents/fasoriel-platform/fasoriel-backend/.env' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function addGeoColumns() {
  console.log('Attempting to add latitude and longitude columns...');
  
  // Note: This requires an 'exec_sql' RPC function in Supabase.
  // If it doesn't exist, this will fail.
  const sql = `
    ALTER TABLE interventions 
    ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8),
    ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8);
  `;
  
  const { data, error } = await supabase.rpc('exec_sql', { sql });
  
  if (error) {
    console.error('Failed to add columns via RPC:', error.message);
    console.log('\nIMPORTANT: Please add the following columns manually in the Supabase SQL Editor:');
    console.log(sql);
  } else {
    console.log('Columns latitude and longitude added successfully!');
  }
}

addGeoColumns();
