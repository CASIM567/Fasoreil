const express = require('express');
const { body, validationResult } = require('express-validator');
const supabase = require('../config/supabase');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

/**
 * GET /api/interventions
 * Liste des interventions selon le rôle
 */
router.get('/', async (req, res) => {
  try {
    let query = supabase
      .from('interventions')
      .select(`
        *,
        client:profiles!interventions_client_id_fkey(id, nom, prenom, email, telephone),
        technicien:profiles!interventions_technicien_id_fkey(id, nom, prenom, telephone),
        service:services(id, nom, prix_base),
        devis(id, montant_total, montant_paye, statut_paiement)
      `)
      .order('created_at', { ascending: false });

    if (req.user.role === 'client') {
      query = query.eq('client_id', req.user.id);
    } else if (req.user.role === 'technicien') {
      query = query.eq('technicien_id', req.user.id);
    }

    const { data, error } = await query;
    if (error) throw error;

    res.json({ success: true, count: data.length, interventions: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * GET /api/interventions/:id
 * Détail d'une intervention
 */
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('interventions')
      .select(`
        *,
        client:profiles!interventions_client_id_fkey(id, nom, prenom, email, telephone, adresse),
        technicien:profiles!interventions_technicien_id_fkey(id, nom, prenom, telephone, specialite),
        service:services(id, nom, description, prix_base),
        devis(*)
      `)
      .eq('id', req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ success: false, message: 'Intervention introuvable' });
    }

    if (req.user.role === 'client' && data.client_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }
    if (req.user.role === 'technicien' && data.technicien_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }

    res.json({ success: true, intervention: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * POST /api/interventions
 * Créer une nouvelle demande de devis (client ou admin)
 */
router.post('/', [
  body('titre').notEmpty().withMessage('Titre requis'),
  body('description').notEmpty().withMessage('Description requise'),
  body('service_id').notEmpty().withMessage('Service requis'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { titre, description, service_id, adresse, localisation, latitude, longitude } = req.body;

    const { count: existingCount } = await supabase
      .from('interventions')
      .select('*', { count: 'exact', head: true });
    const nextNum = (existingCount || 0) + 1;
    const newId = `INT-${String(nextNum).padStart(3, '0')}-${Date.now().toString(36).slice(-4)}`;

    const clientId = req.user.role === 'client' ? req.user.id : req.body.client_id;

    const { data, error } = await supabase
      .from('interventions')
      .insert([{
        id: newId,
        titre,
        description,
        service_id,
        client_id: clientId,
        adresse: adresse || req.user.adresse,
        localisation,
        latitude,
        longitude,
        statut: 'nouvelle',
        chat_history: [{
          text: "Demande d'intervention créée.",
          sender_id: 'system',
          sender_role: 'system',
          date: new Date().toISOString(),
          is_system: true
        }],
      }])
      .select()
      .single();

    if (error) throw error;

    await supabase.from('notifications').insert([{
      user_id: clientId,
      titre: 'Demande de devis reçue',
      message: `Votre demande "${titre}" a bien été enregistrée. L'administrateur va vous envoyer un devis.`,
      type: 'succes',
    }]);

    res.status(201).json({ success: true, message: 'Demande créée', intervention: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * PUT /api/interventions/:id
 * Modifier une intervention (admin ou technicien)
 */
router.put('/:id', async (req, res) => {
  try {
    // 0. Vérifier l'existence et les droits
    const { data: existing, error: getError } = await supabase
      .from('interventions').select('*').eq('id', req.params.id).single();
    
    if (getError || !existing) return res.status(404).json({ success: false, message: 'Intervention introuvable' });
    
    if (req.user.role === 'client' && existing.client_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }
    if (req.user.role === 'technicien' && existing.technicien_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }

    const { 
      titre, description, statut, priorite, technicien_id, 
      date_intervention, date_fin_prevue, notes, rapport_technicien,
      localisation, latitude, longitude 
    } = req.body;

    // Protection simple : seul l'admin peut tout changer, le technicien ne change que son rapport et le statut
    let updateData = {};
    if (req.user.role === 'admin') {
      updateData = { titre, description, statut, priorite, technicien_id, date_intervention, date_fin_prevue, notes, localisation, latitude, longitude };
    } else if (req.user.role === 'technicien') {
      updateData = { rapport_technicien, statut };
    } else if (req.user.role === 'client' && statut === 'annulee') {
      updateData = { statut };
    }

    // Ajouter un message système si le statut change
    if (statut && statut !== existing.statut) {
      const systemMessage = {
        text: `Statut modifié : ${existing.statut} ➔ ${statut}`,
        sender_id: 'system',
        sender_role: 'system',
        date: new Date().toISOString(),
        is_system: true
      };
      updateData.chat_history = [...(existing.chat_history || []), systemMessage];
    }

    const { data, error } = await supabase
      .from('interventions')
      .update(updateData)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    // ─── LOGIQUE DE NOTIFICATIONS AUTOMATIQUES ─────────────────────────────
    if (statut && statut !== existing.statut) {
      const notifications = [];
      const titreNotif = `Mise à jour : ${data.titre}`;
      const messageNotif = `Le statut de l'intervention est passé à : ${statut.replace('_', ' ')}.`;

      // 1. Toujours notifier le client
      notifications.push({
        user_id: data.client_id,
        titre: titreNotif,
        message: messageNotif,
        type: statut === 'annulee' ? 'erreur' : 'info'
      });

      // 2. Notifier l'admin et le technicien (SAUF si c'est 'terminee')
      if (statut !== 'terminee') {
        // Notifier l'admin (on suppose un ID fixe ou on le cherche, ici on notifie tout admin potentiel)
        // Pour faire simple, on notifie l'admin qui a créé l'intervention ou on utilise un ID admin connu
        // Dans ce système, l'admin est M. Ouedraogo
        notifications.push({
          user_id: '9ca46364-b1a9-4dbf-9356-609d655c4495', 
          titre: titreNotif,
          message: `[ADMIN] ${messageNotif} (Client: ${req.user.nom})`,
          type: 'info'
        });

        // Notifier le technicien si assigné
        if (data.technicien_id) {
          notifications.push({
            user_id: data.technicien_id,
            titre: titreNotif,
            message: messageNotif,
            type: 'info'
          });
        }
      }

      if (notifications.length > 0) {
        await supabase.from('notifications').insert(notifications);
      }
    }

    res.json({ success: true, message: 'Intervention mise à jour', intervention: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * POST /api/interventions/:id/message
 * Ajouter un message au chat de l'intervention
 */
router.post('/:id/message', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: 'Message vide' });

    // 1. Récupérer l'historique actuel et vérifier les droits
    const { data: current, error: getError } = await supabase
      .from('interventions')
      .select('chat_history, client_id, technicien_id')
      .eq('id', req.params.id)
      .single();

    if (getError || !current) return res.status(404).json({ success: false, message: 'Intervention introuvable' });

    if (req.user.role === 'client' && current.client_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }
    if (req.user.role === 'technicien' && current.technicien_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }

    const newMessage = {
      text,
      sender_id: req.user.id,
      sender_role: req.user.role,
      sender_name: req.user.nom,
      date: new Date().toISOString()
    };

    const newHistory = [...(current.chat_history || []), newMessage];

    // 2. Mettre à jour
    const { data, error } = await supabase
      .from('interventions')
      .update({ chat_history: newHistory })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    // Notifier les autres participants
    const notifs = [];
    if (req.user.role !== 'admin') {
      notifs.push({ user_id: '9ca46364-b1a9-4dbf-9356-609d655c4495', titre: 'Nouveau message chat', message: `${req.user.nom} a écrit sur l'intervention #${req.params.id.slice(0,5)}`, type: 'info' });
    }
    if (req.user.id !== current.client_id) {
      notifs.push({ user_id: current.client_id, titre: 'Message de l\'expert', message: `L'équipe FASO RIEL a répondu à votre demande.`, type: 'info' });
    }
    if (current.technicien_id && req.user.id !== current.technicien_id) {
      notifs.push({ user_id: current.technicien_id, titre: 'Nouveau message Admin/Client', message: `Nouveau message sur votre mission #${req.params.id.slice(0,5)}`, type: 'info' });
    }

    if (notifs.length > 0) {
      await supabase.from('notifications').insert(notifs);
    }

    res.json({ success: true, message: 'Message envoyé', chat_history: data.chat_history });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * DELETE /api/interventions/:id
 * Supprimer une intervention (admin uniquement)
 */
router.delete('/:id', roleMiddleware('admin'), async (req, res) => {
  try {
    const { error } = await supabase
      .from('interventions')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ success: true, message: 'Intervention supprimée' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

module.exports = router;
