require('dotenv').config();
const supabase = require('./src/config/supabase');

async function checkUsers() {
  const { data, error } = await supabase.from('users').select('id, email, role, nom, prenom');
  console.log('Users in DB:', data);
  if (error) console.error(error);
}
checkUsers();
