require('dotenv').config();
const supabase = require('./src/config/supabase');

async function checkSchema() {
  // Try inserting with a UUID id
  const { data, error } = await supabase
    .from('interventions')
    .select('id, titre, statut')
    .limit(3);
  
  console.log('Sample interventions:', JSON.stringify(data, null, 2));
  console.log('Error:', error);
  
  // Check if id looks like UUID or custom
  if (data && data.length > 0) {
    console.log('\nID format of existing records:', data[0].id);
  }
}

checkSchema();
