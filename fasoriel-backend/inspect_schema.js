require('dotenv').config();
const supabase = require('./src/config/supabase');

async function inspect() {
  console.log('--- Services Table ---');
  const { data: services, error: sError } = await supabase.from('services').select('*').limit(5);
  console.log('Services:', services);
  if (sError) console.error('Services Error:', sError);

  console.log('\n--- Checking for "appareils" table ---');
  const { data: appareils, error: aError } = await supabase.from('appareils').select('*').limit(5);
  if (aError) {
    console.log('Table "appareils" does not exist or error:', aError.message);
  } else {
    console.log('Appareils table exists:', appareils);
  }

  console.log('\n--- Checking columns of "services" ---');
  // Since we can't easily get schema, we look at the first record
  if (services && services.length > 0) {
    console.log('Columns in services:', Object.keys(services[0]));
  }
}
inspect();
