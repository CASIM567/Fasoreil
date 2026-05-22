require('dotenv').config({ path: 'c:/Users/USER/Documents/fasoriel-platform/fasoriel-backend/.env' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function test() {
  const { data: pData } = await supabase.from('profiles').select('*').limit(1);
  console.log('Profiles columns:', Object.keys(pData[0] || {}));
  
  const { data: iData } = await supabase.from('interventions').select('*').limit(1);
  console.log('Interventions columns:', Object.keys(iData[0] || {}));
}
test();
