require('dotenv').config();
const supabase = require('./src/config/supabase');

async function check() {
  const { data, error } = await supabase.from('services').select('*');
  console.log('All Services:', data);
  if (error) console.error(error);
}
check();
