const express = require('express');
const crypto = require('crypto');
const supabase = require('../config/supabase');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Configuration CinetPay (à remplacer par des variables d'environnement en production)
// Mode Test par défaut si non fourni
const CINETPAY_API_KEY = process.env.CINETPAY_API_KEY || 'test_api_key_123456789';
const CINETPAY_SITE_ID = process.env.CINETPAY_SITE_ID || '123456';
// L'URL de base du backend, utile pour le webhook Ngrok/Prod
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000'; 

/**
 * POST /api/payments/init
 * Initialiser un paiement CinetPay pour un devis
 */
router.post('/init', authMiddleware, async (req, res) => {
  try {
    const { devis_id, telephone } = req.body;
    
    if (!devis_id) return res.status(400).json({ success: false, message: 'ID du devis requis' });

    // 1. Récupérer les infos du devis et du client
    const { data: devis, error } = await supabase
      .from('devis')
      .select('*, intervention:interventions(client_id, client:profiles!interventions_client_id_fkey(nom, prenom, email))')
      .eq('id', devis_id)
      .single();

    if (error || !devis) return res.status(404).json({ success: false, message: 'Devis introuvable' });
    
    // Sécurité: vérifier que le client connecté est bien le propriétaire du devis
    if (req.user.role === 'client' && devis.intervention.client_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }

    if (devis.statut_paiement === 'paye') {
      return res.status(400).json({ success: false, message: 'Ce devis est déjà payé' });
    }

    const montant_restant = devis.montant_total - (devis.montant_paye || 0);
    const transaction_id = `CINETPAY-${devis_id}-${Date.now()}`;

    // 2. Préparer les données pour CinetPay
    const paymentData = {
      apikey: CINETPAY_API_KEY,
      site_id: CINETPAY_SITE_ID,
      transaction_id: transaction_id,
      amount: montant_restant,
      currency: "XOF",
      channels: "MOBILE_MONEY", // On force Mobile Money pour Orange/Moov
      description: `Paiement Devis ${devis_id}`,
      customer_name: devis.intervention.client?.nom || "Client",
      customer_surname: devis.intervention.client?.prenom || "FasoRiel",
      customer_email: devis.intervention.client?.email || "contact@fasoriel.com",
      customer_phone_number: telephone || req.user.telephone || "00000000",
      customer_address: "Burkina Faso",
      customer_city: "Ouagadougou",
      customer_country: "BF",
      customer_state: "BF",
      customer_zip_code: "00226",
      notify_url: `${BACKEND_URL}/api/payments/webhook`,
      return_url: `${process.env.CLIENT_URL || 'http://localhost:3000'}/mes-devis`,
      metadata: devis_id // On garde l'ID du devis en metadata
    };

    // 3. Appel à l'API CinetPay (Simulé pour le moment car nous utilisons des clés de test)
    // En production, vous décommenterez le fetch vers CinetPay
    
    /*
    const response = await fetch('https://api-checkout.cinetpay.com/v2/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paymentData)
    });
    const result = await response.json();
    if (result.code !== '201') {
      throw new Error(result.description);
    }
    const payment_url = result.data.payment_url;
    */
    
    // SIMULATION (À remplacer par le code ci-dessus en prod)
    const payment_url = `https://checkout.cinetpay.com/payment/${transaction_id}`;

    res.json({ 
      success: true, 
      payment_url, 
      transaction_id,
      message: 'Lien de paiement généré avec succès. Redirection...'
    });

  } catch (err) {
    console.error('Erreur Init Payment:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * POST /api/payments/webhook
 * Appelé par CinetPay pour confirmer le statut du paiement (URL Publique)
 */
router.post('/webhook', async (req, res) => {
  try {
    // CinetPay envoie cpm_trans_id, cpm_site_id, etc.
    const { cpm_trans_id, cpm_site_id } = req.body;
    
    if (!cpm_trans_id) {
      return res.status(400).send('Transaction ID manquant');
    }

    // 1. Appeler CinetPay pour vérifier le statut réel (Sécurité obligatoire)
    /*
    const checkResponse = await fetch('https://api-checkout.cinetpay.com/v2/payment/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apikey: CINETPAY_API_KEY,
        site_id: cpm_site_id,
        transaction_id: cpm_trans_id
      })
    });
    const checkResult = await checkResponse.json();
    */

    // SIMULATION
    const checkResult = {
      code: "00", // Succès
      data: {
        amount: 50000,
        metadata: req.body.devis_id || cpm_trans_id.split('-')[1] // Extraction simulée
      }
    };

    if (checkResult.code === "00") { // 00 = Transaction réussie chez CinetPay
      const devis_id = checkResult.data.metadata;
      
      // Mettre à jour le devis en base de données
      const { error } = await supabase
        .from('devis')
        .update({ 
          statut_paiement: 'paye',
          montant_paye: checkResult.data.amount
        })
        .eq('id', devis_id);

      if (error) throw error;
      
      console.log(`[CINETPAY] Devis ${devis_id} payé avec succès !`);
    } else {
      console.log(`[CINETPAY] Échec du paiement pour la transaction ${cpm_trans_id}`);
    }

    // Il faut toujours répondre 200 OK à CinetPay sinon ils renvoient la requête
    res.status(200).send('OK');

  } catch (err) {
    console.error('Erreur Webhook CinetPay:', err);
    res.status(500).send('Erreur Serveur');
  }
});

/**
 * Route de TEST (À supprimer en production)
 * Permet de déclencher le webhook manuellement pour valider un paiement en local
 */
router.post('/simulate-webhook', async (req, res) => {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({ success: false, message: 'Cette route est uniquement disponible en mode développement.' });
  }
  try {
    const { devis_id, montant } = req.body;
    
    const { error } = await supabase
      .from('devis')
      .update({ 
        statut_paiement: 'paye',
        montant_paye: montant
      })
      .eq('id', devis_id);

    if (error) throw error;
    res.json({ success: true, message: 'Paiement simulé avec succès !' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
