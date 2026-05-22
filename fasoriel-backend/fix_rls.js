require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Use service key with explicit options
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    }
  }
);

async function disableRLS() {
  console.log('Testing with service role key...');
  
  // Try direct insert to test RLS bypass
  const { data, error } = await supabase
    .from('interventions')
    .insert([{
      id: 'INT-TEST-' + Date.now().toString(36),
      titre: 'TEST RLS BYPASS',
      description: 'Test',
      service_id: 'b513757b-1b21-42ed-b5e0-521326fd7898',
      client_id: null,
      adresse: 'Test',
      statut: 'nouvelle',
      chat_history: []
    }])
    .select()
    .single();
  
  if (error) {
    console.error('RLS still blocking with service key:', error);
    console.log('\nYou need to disable RLS on the interventions table in Supabase dashboard.');
    console.log('Go to: https://supabase.com/dashboard/project/zcrsooefmlvtmzpkkdcs/editor');
    console.log('Run this SQL:\n');
    console.log('ALTER TABLE interventions DISABLE ROW LEVEL SECURITY;');
    console.log('ALTER TABLE notifications DISABLE ROW LEVEL SECURITY;');
  } else {
    console.log('SUCCESS! RLS bypass works:', data.id);
    // Clean up test record
    await supabase.from('interventions').delete().eq('id', data.id);
    console.log('Test record deleted.');
  }
}

disableRLS();
