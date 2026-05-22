const express = require('express');
const supabase = require('../config/supabase');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Protection de toutes les routes de messagerie
router.use(authMiddleware);

/**
 * POST /api/messages
 * Envoyer un message direct
 */
router.post('/', async (req, res) => {
  try {
    const { receiver_id, text } = req.body;
    const sender_id = req.user.id;

    if (!receiver_id || !text) {
      return res.status(400).json({ success: false, message: 'Destinataire et message requis' });
    }

    const { data, error } = await supabase
      .from('direct_messages')
      .insert([{ sender_id, receiver_id, text }])
      .select()
      .single();

    if (error) {
        console.error('Supabase Error:', error);
        return res.status(error.code === '42P01' ? 404 : 403).json({ success: false, error: error });
    }

    // Ajouter une notification pour le destinataire
    await supabase.from('notifications').insert([{
      user_id: receiver_id,
      titre: 'Nouveau message direct',
      message: `${req.user.nom || 'Quelqu\'un'} vous a envoyé un message : "${text.slice(0, 30)}..."`,
      type: 'info'
    }]);

    res.status(201).json({ success: true, message: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/messages/:userId
 * Récupérer la discussion avec un utilisateur spécifique
 */
router.get('/:userId', async (req, res) => {
  try {
    const myId = req.user.id;
    const otherId = req.params.userId;

    const { data, error } = await supabase
      .from('direct_messages')
      .select('*')
      .or(`and(sender_id.eq.${myId},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${myId})`)
      .order('created_at', { ascending: true });

    if (error) {
        return res.status(403).json({ success: false, error: error });
    }

    res.json({ success: true, messages: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/messages/recent/contacts
 * Liste des derniers contacts avec qui on a discuté
 */
router.get('/recent/contacts', async (req, res) => {
    try {
        const myId = req.user.id;
        const { data, error } = await supabase
            .from('direct_messages')
            .select('sender_id, receiver_id, created_at')
            .or(`sender_id.eq.${myId},receiver_id.eq.${myId}`)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const contactIds = [...new Set(data.map(m => m.sender_id === myId ? m.receiver_id : m.sender_id))];
        
        const { data: profiles, error: pError } = await supabase
            .from('profiles')
            .select('id, nom, prenom, role, avatar_url')
            .in('id', contactIds);

        if (pError) throw pError;

        res.json({ success: true, contacts: profiles });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
