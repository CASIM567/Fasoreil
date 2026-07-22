const express = require('express');
const { body, validationResult } = require('express-validator');
const { createClient } = require('@supabase/supabase-js');
const supabase = require('../config/supabase');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { sendWelcomeEmail } = require('../utils/emailService');

const routerUsers = express.Router();
const routerServices = express.Router();
const routerDevis = express.Router();

// ─── USERS ────────────────────────────────────────────────────────────
/**
 * GET /api/users/company/settings/public
 * Récupérer les paramètres de l'entreprise (infos de contact uniquement, route publique)
 */
routerUsers.get('/company/settings/public', async (req, res) => {
  try {
    const { data, error } = await supabase.from('company_settings').select('company_name, contact_phone, contact_email, contact_address').eq('id', 1).single();
    if (error && error.code !== 'PGRST116') throw error;
    res.json({ success: true, settings: data || { company_name: 'Faso Riel', contact_phone: '', contact_email: '', contact_address: '' } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerUsers.use(authMiddleware);

routerUsers.get('/', roleMiddleware('admin'), async (req, res) => {
  try {
    const { role } = req.query;
    let query = supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (role) query = query.eq('role', role);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, count: data.length, users: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * GET /api/users/company/settings
 * Récupérer les paramètres de l'entreprise
 */
routerUsers.get('/company/settings', roleMiddleware('admin'), async (req, res) => {
  try {
    const { data, error } = await supabase.from('company_settings').select('*').eq('id', 1).single();
    if (error && error.code !== 'PGRST116') throw error;
    res.json({ success: true, settings: data || { email_user: '', email_pass: '', company_name: 'Faso Riel', contact_phone: '', contact_email: '', contact_address: '' } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * PUT /api/users/company/settings
 * Mettre à jour les paramètres de l'entreprise
 */
routerUsers.put('/company/settings', roleMiddleware('admin'), async (req, res) => {
  try {
    const { email_user, email_pass, company_name, contact_phone, contact_email, contact_address } = req.body;
    const { data, error } = await supabase
      .from('company_settings')
      .upsert({ id: 1, email_user, email_pass, company_name, contact_phone, contact_email, contact_address })
      .select()
      .single();
    if (error) throw error;
    res.json({ success: true, message: 'Paramètres mis à jour', settings: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerUsers.get('/:id', async (req, res) => {
  try {
    // Un utilisateur peut voir son propre profil, ou un admin peut voir n'importe quel profil
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', req.params.id).single();
    if (error || !data) return res.status(404).json({ success: false, message: 'Utilisateur introuvable' });
    res.json({ success: true, user: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerUsers.put('/:id', async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }
    const { nom, prenom, telephone, adresse, specialite, actif } = req.body;
    const { data, error } = await supabase
      .from('profiles').update({ nom, prenom, telephone, adresse, specialite, actif })
      .eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json({ success: true, message: 'Utilisateur mis à jour', user: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

const bcrypt = require('bcryptjs');

routerUsers.post('/technicien', roleMiddleware('admin'), async (req, res) => {
  try {
    const { email, nom, prenom, telephone, adresse, specialite } = req.body;
    
    // Génération d'un mot de passe automatique sécurisé
    const generatedPassword = 'Faso@' + Math.random().toString(36).slice(2, 8).toUpperCase();

    // 1. Check if email exists
    const { data: existing } = await supabase.from('profiles').select('id').eq('email', email).single();
    if (existing) {
      return res.status(400).json({ success: false, message: 'Cet email est déjà utilisé' });
    }

    // 2. Create Auth User
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password: generatedPassword,
      email_confirm: true,
    });
    if (authError) throw authError;

    // 3. Create Profile with role 'technicien' and must_change_password: true
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert([{ 
        id: authData.user.id, 
        email, 
        nom, 
        prenom, 
        telephone, 
        role: 'technicien', 
        adresse, 
        specialite,
        must_change_password: true 
      }])
      .select()
      .single();
      
    if (profileError) {
      await supabase.auth.admin.deleteUser(authData.user.id);
      throw profileError;
    }

    // 4. Récupérer les paramètres SMTP de l'entreprise et envoyer l'email
    const { data: settings } = await supabase.from('company_settings').select('*').eq('id', 1).single();
    
    sendWelcomeEmail(email, generatedPassword, `${prenom} ${nom}`, settings).catch(err => {
      console.error("Erreur lors de l'envoi de l'email:", err);
    });

    res.status(201).json({ success: true, message: 'Technicien créé et email envoyé', user: profile });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * PUT /api/users/:id/reset-password
 * Réinitialiser le mot de passe d'un technicien (admin seulement)
 */
routerUsers.put('/:id/reset-password', roleMiddleware('admin'), async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Mot de passe invalide (minimum 6 caractères)' });
    }

    const { error } = await supabase.auth.admin.updateUserById(req.params.id, {
      password: newPassword,
    });

    if (error) throw error;

    // Marquer que le technicien doit changer son mot de passe
    await supabase.from('profiles').update({ must_change_password: true }).eq('id', req.params.id);

    res.json({ success: true, message: 'Mot de passe réinitialisé avec succès' });
  } catch (err) {
    console.error('Erreur reset password:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});


// ─── SERVICES ─────────────────────────────────────────────────────────
routerServices.get('/', async (req, res) => {
  const localSupabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  try {
    const { data, error } = await localSupabase.from('services').select('*').order('nom');
    console.log('--- Services Fetch Debug (Fresh Client) ---');
    console.log('Data returned:', data ? data.length : 'null', 'items');
    console.log('Error returned:', error);
    if (error) throw error;
    res.json({ success: true, services: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * POST /api/services/upload-image
 * Reçoit l'image en corps brut (application/octet-stream) et l'upload vers Supabase Storage.
 * Retourne l'URL publique de l'image.
 */
routerServices.post(
  '/upload-image',
  authMiddleware,
  roleMiddleware('admin'),
  express.raw({ type: 'application/octet-stream', limit: '10mb' }),
  async (req, res) => {
    try {
      const ext = (req.query.ext || 'jpg').toString().replace(/[^a-z0-9]/gi, '').toLowerCase();
      const filename = `services/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('services-images')
        .upload(filename, req.body, {
          contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('services-images')
        .getPublicUrl(filename);

      res.json({ success: true, url: urlData.publicUrl });
    } catch (err) {
      console.error('Upload image error:', err);
      res.status(500).json({ success: false, message: "Erreur d'upload", error: err.message });
    }
  }
);

routerServices.post('/', authMiddleware, roleMiddleware('admin'), async (req, res) => {

  try {
    const { nom, description, image_url, details } = req.body;
    const { data, error } = await supabase
      .from('services').insert([{ 
        nom, 
        description, 
        image_url, 
        details: details || [] 
      }]).select().single();
    if (error) throw error;
    res.status(201).json({ success: true, message: 'Service créé', service: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerServices.put('/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { nom, description, actif, image_url, details } = req.body;
    const { data, error } = await supabase
      .from('services').update({ 
        nom, 
        description, 
        actif, 
        image_url, 
        details: details || [] 
      })
      .eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json({ success: true, message: 'Service mis à jour', service: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerServices.delete('/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const { error } = await supabase.from('services').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true, message: 'Service supprimé' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

// ─── DEVIS ────────────────────────────────────────────────────────────
routerDevis.use(authMiddleware);

routerDevis.get('/', async (req, res) => {
  try {
    let query = supabase
      .from('devis')
      .select('*, intervention:interventions!inner(id, titre, client_id, technicien_id)')
      .order('created_at', { ascending: false });

    if (req.user.role === 'client') {
      query = query.eq('intervention.client_id', req.user.id);
    } else if (req.user.role === 'technicien') {
      query = query.eq('intervention.technicien_id', req.user.id);
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, devis: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerDevis.post('/', roleMiddleware('admin'), async (req, res) => {
  try {
    const { intervention_id, montant_total, description, valide_jusqu_au } = req.body;
    const { data, error } = await supabase
      .from('devis').insert([{ intervention_id, montant_total, description, valide_jusqu_au }])
      .select().single();
    if (error) throw error;

    const { data: intervention } = await supabase
      .from('interventions').select('client_id, titre, statut').eq('id', intervention_id).single();

    if (intervention) {
      if (intervention.statut === 'nouvelle') {
        await supabase.from('interventions').update({ statut: 'devis_envoye' }).eq('id', intervention_id);
      }
      
      await supabase.from('notifications').insert([{
        user_id: intervention.client_id,
        titre: 'Devis reçu',
        message: `Un devis de ${montant_total.toLocaleString()} FCFA a été établi pour "${intervention.titre}"`,
        type: 'info',
      }]);
    }

    res.status(201).json({ success: true, message: 'Devis créé', devis: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerDevis.put('/:id/paiement', roleMiddleware('admin'), async (req, res) => {
  try {
    const { montant_paye } = req.body;
    const { data: devisActuel } = await supabase.from('devis').select('*').eq('id', req.params.id).single();
    if (!devisActuel) return res.status(404).json({ success: false, message: 'Devis introuvable' });

    const nouveauMontantPaye = (devisActuel.montant_paye || 0) + montant_paye;
    let statut_paiement = 'partiel';
    if (nouveauMontantPaye >= devisActuel.montant_total) statut_paiement = 'paye';

    const { data, error } = await supabase
      .from('devis').update({ montant_paye: nouveauMontantPaye, statut_paiement })
      .eq('id', req.params.id).select().single();
    if (error) throw error;

    res.json({ success: true, message: 'Paiement enregistré', devis: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * PUT /api/devis/:id/client-paiement
 * Permettre au client de payer son devis (simulation)
 */
routerDevis.put('/:id/client-paiement', async (req, res) => {
  try {
    const { montant_paye } = req.body;
    const { data: devisActuel } = await supabase
      .from('devis')
      .select('*, intervention:interventions(client_id)')
      .eq('id', req.params.id)
      .single();

    if (!devisActuel) return res.status(404).json({ success: false, message: 'Devis introuvable' });
    if (devisActuel.intervention.client_id !== req.user.id) return res.status(403).json({ success: false, message: 'Accès refusé' });

    const nouveauMontantPaye = (devisActuel.montant_paye || 0) + montant_paye;
    let statut_paiement = 'partiel';
    if (nouveauMontantPaye >= devisActuel.montant_total) statut_paiement = 'paye';

    const { data, error } = await supabase
      .from('devis').update({ montant_paye: nouveauMontantPaye, statut_paiement })
      .eq('id', req.params.id).select().single();
    if (error) throw error;

    // Notification à l'admin
    await supabase.from('notifications').insert([{
      user_id: '9ca46364-b1a9-4dbf-9356-609d655c4495', // L'ID réel de l'admin
      titre: 'Nouveau paiement reçu',
      message: `Un client a effectué un versement de ${montant_paye.toLocaleString()} F pour une intervention.`,
      type: 'succes',
    }]);

    res.json({ success: true, message: 'Paiement effectué avec succès', devis: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

// ─── NOTIFICATIONS ────────────────────────────────────────────────────
const routerNotifications = express.Router();
routerNotifications.use(authMiddleware);

routerNotifications.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('notifications').select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) throw error;
    res.json({ success: true, notifications: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerNotifications.put('/marquer-tout-lu', async (req, res) => {
  try {
    const { error } = await supabase
      .from('notifications').update({ lu: true })
      .eq('user_id', req.user.id);
    if (error) throw error;
    res.json({ success: true, message: 'Toutes les notifications marquées comme lues' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

routerNotifications.put('/:id/lu', async (req, res) => {
  try {
    const { error } = await supabase
      .from('notifications').update({ lu: true })
      .eq('id', req.params.id).eq('user_id', req.user.id);
    if (error) throw error;
    res.json({ success: true, message: 'Notification marquée comme lue' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

module.exports = { routerUsers, routerServices, routerDevis, routerNotifications };
