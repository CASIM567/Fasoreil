require('dotenv').config();
const supabase = require('./src/config/supabase');

async function inspect() {
  console.log('--- Interventions Table Columns ---');
  const { data, error } = await supabase.from('interventions').select('*').limit(1);
  if (data && data.length > 0) {
    console.log('Columns in interventions:', Object.keys(data[0]));
  }
  
  console.log('\n--- Checking for any table related to appareils ---');
  // We can't list tables, but we can guess common names
  const tables = ['appareils', 'devices', 'equipements', 'service_appareils'];
  for (const t of tables) {
    const { error } = await supabase.from(t).select('id').limit(1);
    if (!error) console.log(`Table "${t}" EXISTS!`);
    else console.log(`Table "${t}" does not exist: ${error.message}`);
  }
}
inspect();
