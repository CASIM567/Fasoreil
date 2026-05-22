require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function setup() {
  console.log('Tentative de création de la table company_settings...');
  
  // Note: createClient avec SERVICE_KEY permet parfois de contourner certaines RLS
  // mais la création de table doit se faire via SQL Editor ou migration.
  // Cependant, on peut tester si on peut insérer/upserter.
  
  const { error } = await supabase.from('company_settings').select('id').limit(1);
  
  if (error && error.code === 'PGRST116') {
      console.log("La table n'existe probablement pas. Veuillez exécuter le SQL suivant dans Supabase :");
      console.log(`
CREATE TABLE IF NOT EXISTS company_settings (
  id INT PRIMARY KEY DEFAULT 1,
  email_user TEXT,
  email_pass TEXT,
  company_name TEXT DEFAULT 'Faso Riel'
);

INSERT INTO company_settings (id, email_user, email_pass, company_name) 
VALUES (1, '', '', 'Faso Riel')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin full access" ON company_settings FOR ALL TO authenticated USING (true);
      `);
  } else if (error) {
      console.error("Erreur lors de la vérification :", error.message);
  } else {
      console.log("La table existe déjà !");
  }
}

setup();
