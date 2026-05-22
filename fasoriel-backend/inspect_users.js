require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkProfilesTable() {
  const { data, error } = await supabase.from('profiles').select('*').limit(1);
  if (error) {
    console.error('Error:', error);
  } else if (data && data.length > 0) {
    console.log('Columns in users table:', Object.keys(data[0]));
    console.log('Sample data:', data[0]);
  } else {
    console.log('No users found or table empty.');
  }
}

checkProfilesTable();
