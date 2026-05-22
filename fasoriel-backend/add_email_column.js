require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function addEmailChangedAt() {
  console.log('Adding email_changed_at column to profiles table...');
  
  // We use rpc to execute raw SQL
  const { error } = await supabase.rpc('exec_sql', {
    sql: `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_changed_at TIMESTAMPTZ DEFAULT NULL;`
  });
  
  if (error) {
    console.log('RPC not available, trying direct approach...');
    // Try using the REST API directly
    const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'apikey': process.env.SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ sql: `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_changed_at TIMESTAMPTZ DEFAULT NULL;` })
    });
    const data = await response.json();
    console.log('Response:', data);
  } else {
    console.log('Column added successfully!');
  }
}

addEmailChangedAt();
