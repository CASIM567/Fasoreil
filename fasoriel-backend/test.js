require('dotenv').config();
const supabase = require('./src/config/supabase');

async function test() {
  const { data, error } = await supabase.from('services').select('*');
  console.log('Services in DB:', data);
  console.log('Error:', error);
}
test();
