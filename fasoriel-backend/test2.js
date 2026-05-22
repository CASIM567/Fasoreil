require('dotenv').config();
const supabase = require('./src/config/supabase');

async function test() {
  const { data, error } = await supabase.from('interventions').select('*');
  console.log('Interventions in DB:', data);
  console.log('Error:', error);
}
test();