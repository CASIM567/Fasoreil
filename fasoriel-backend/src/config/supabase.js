const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('ERREUR : Variables SUPABASE_URL et SUPABASE_SERVICE_KEY manquantes dans .env');
  process.exit(1);
}

// Client service_role pour les opérations de données (bypass RLS)
// IMPORTANT: autoRefreshToken et persistSession doivent être false
// pour éviter que la session utilisateur vienne polluer les requêtes
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  }
});

module.exports = supabase;
