const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const { OAuth2Client } = require('google-auth-library');
const supabase = require('../config/supabase');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Client Google OAuth2 pour vérifier les ID tokens
const googleClient = new OAuth2Client(process.env.GOOGLE_WEB_CLIENT_ID);

// LImiteur de requêtes pour protéger l'authentification des attaques par brute-force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 tentatives maximum par adresse IP toutes les 15 minutes
  message: { 
    success: false, 
    message: "Trop de tentatives de connexion ou d'inscription depuis cette IP. Veuillez réessayer dans 15 minutes." 
  },
  standardHeaders: true, // Renvoie les infos de limite dans les headers standard
  legacyHeaders: false, // Désactive les headers legacy
});

// Client séparé pour les opérations d'authentification Supabase
// Cela évite de polluer le client service_role avec des sessions utilisateurs
const supabaseAuth = createClient(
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

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * POST /api/auth/register
 * Inscription d'un nouvel utilisateur
 */
router.post('/register', authLimiter, [
  body('email').isEmail().withMessage('Email invalide'),
  body('password').isLength({ min: 6 }).withMessage('Mot de passe minimum 6 caractères'),
  body('nom').notEmpty().withMessage('Nom requis'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { email, password, nom, prenom, telephone, adresse, specialite } = req.body;
    const role = 'client'; // On force le rôle à client pour les inscriptions publiques
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) {
      return res.status(400).json({ success: false, message: 'Cet email est déjà utilisé' });
    }

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (authError) throw authError;

    const hashedPassword = await bcrypt.hash(password, 12);

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert([{ id: authData.user.id, email, nom, prenom, telephone, role, adresse, specialite }])
      .select()
      .single();

    if (profileError) throw profileError;

    const token = generateToken(profile);

    res.status(201).json({
      success: true,
      message: 'Compte créé avec succès',
      token,
      user: { id: profile.id, email: profile.email, nom: profile.nom, role: profile.role }
    });
  } catch (err) {
    console.error('Erreur register:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * POST /api/auth/login
 * Connexion utilisateur
 */
router.post('/login', authLimiter, [
  body('email').isEmail().withMessage('Email invalide'),
  body('password').notEmpty().withMessage('Mot de passe requis'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { email, password } = req.body;

    const { data: authData, error: authError } = await supabaseAuth.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .eq('actif', true)
      .single();

    if (profileError || !profile) {
      return res.status(401).json({ success: false, message: 'Compte inactif ou introuvable' });
    }

    const token = generateToken(profile);

    res.json({
      success: true,
      message: 'Connexion réussie',
      token,
      user: {
        id: profile.id,
        email: profile.email,
        nom: profile.nom,
        prenom: profile.prenom,
        role: profile.role,
        telephone: profile.telephone,
        adresse: profile.adresse,
        specialite: profile.specialite,
      }
    });
  } catch (err) {
    console.error('Erreur login:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * POST /api/auth/google
 * Connexion via Google OAuth — vérifie via l'API userinfo de Google
 */
router.post('/google', authLimiter, async (req, res) => {
  try {
    const { idToken, accessToken } = req.body;
    if (!idToken && !accessToken) {
      return res.status(400).json({ success: false, message: 'Jeton Google (idToken ou accessToken) requis' });
    }

    let googleUser;

    // 1. Si un ID Token est fourni, essayer de le valider
    if (idToken && idToken.includes('.')) {
      try {
        console.log('Tentative de validation ID Token Google...');
        const ticket = await googleClient.verifyIdToken({
          idToken: idToken,
          audience: [
            process.env.GOOGLE_WEB_CLIENT_ID,
            process.env.GOOGLE_ANDROID_CLIENT_ID
          ].filter(Boolean)
        });
        const payload = ticket.getPayload();
        googleUser = {
          email: payload.email,
          name: payload.name,
          picture: payload.picture,
          sub: payload.sub
        };
        console.log('ID Token validé avec succès pour:', googleUser.email);
      } catch (idTokenErr) {
        console.error('Échec de la validation ID Token:', idTokenErr.message);
        // On n'échoue pas de suite, on tentera l'access token s'il est présent
      }
    }

    // 2. Si l'utilisateur n'est pas résolu et qu'un Access Token est fourni, interroger l'API userinfo de Google
    if (!googleUser && accessToken) {
      try {
        console.log('Tentative de validation via l\'API Google userinfo...');
        const https = require('https');
        googleUser = await new Promise((resolve, reject) => {
          const options = {
            hostname: 'www.googleapis.com',
            path: '/oauth2/v3/userinfo',
            method: 'GET',
            headers: { Authorization: `Bearer ${accessToken}` }
          };
          const request = https.request(options, (response) => {
            let data = '';
            response.on('data', chunk => data += chunk);
            response.on('end', () => {
              if (response.statusCode === 200) {
                resolve(JSON.parse(data));
              } else {
                reject(new Error(`Google API: ${response.statusCode} - ${data}`));
              }
            });
          });
          request.on('error', reject);
          request.end();
        });
        console.log('Access Token validé via userinfo pour:', googleUser.email);
      } catch (accessTokenErr) {
        console.error('Échec de la validation via l\'API userinfo:', accessTokenErr.message);
      }
    }

    if (!googleUser) {
      return res.status(401).json({ success: false, message: 'Jeton Google invalide ou expiré' });
    }

    const { email, name, picture, sub: googleId } = googleUser;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email non disponible via Google' });
    }

    // Chercher un profil existant
    let { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', email)
      .single();

    if (!profile) {
      // Créer un utilisateur Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: { google_id: googleId, avatar_url: picture },
      });

      if (authError && authError.message !== 'User already registered') {
        throw authError;
      }

      // Extraire nom / prénom depuis le nom complet Google
      const nameParts = (name || email.split('@')[0]).trim().split(' ');
      const prenom = nameParts[0] || '';
      const nom = nameParts.slice(1).join(' ') || prenom;

      const finalId = authData?.user?.id;
      if (!finalId) throw new Error('Impossible de récupérer l\'ID utilisateur');

      const { data: newProfile, error: profileError } = await supabase
        .from('profiles')
        .insert([{
          id: finalId,
          email,
          nom,
          prenom,
          role: 'client',
          avatar_url: picture || null,
          actif: true,
        }])
        .select()
        .single();

      if (profileError) throw profileError;
      profile = newProfile;
    }

    if (!profile.actif) {
      return res.status(401).json({ success: false, message: 'Compte désactivé. Contactez l\'administrateur.' });
    }

    // Mettre à jour la photo si elle a changé
    if (picture && profile.avatar_url !== picture) {
      await supabase.from('profiles').update({ avatar_url: picture }).eq('id', profile.id);
      profile.avatar_url = picture;
    }

    const token = generateToken(profile);

    res.json({
      success: true,
      message: 'Connexion Google réussie',
      token,
      user: {
        id: profile.id,
        email: profile.email,
        nom: profile.nom,
        prenom: profile.prenom,
        role: profile.role,
        telephone: profile.telephone,
        adresse: profile.adresse,
        avatar_url: profile.avatar_url,
        specialite: profile.specialite,
      }
    });
  } catch (err) {
    console.error('Erreur auth Google:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * GET /api/auth/me
 * Profil de l'utilisateur connecté
 */
router.get('/me', authMiddleware, async (req, res) => {
  res.json({ success: true, user: req.user });
});

/**
 * PUT /api/auth/me
 * Modifier son propre profil
 */
router.put('/me', authMiddleware, async (req, res) => {
  try {
    const { nom, prenom, telephone, adresse, avatar_url } = req.body;
    const { data, error } = await supabase
      .from('profiles')
      .update({ nom, prenom, telephone, adresse, avatar_url })
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, message: 'Profil mis à jour', user: data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * PUT /api/auth/password
 * Changer son mot de passe (vérification de l'ancien)
 */
router.put('/password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Champs requis manquants' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Le mot de passe doit contenir au moins 6 caractères' });
    }

    // Vérifier l'ancien mot de passe via signIn
    const { error: signInError } = await supabaseAuth.auth.signInWithPassword({
      email: req.user.email,
      password: currentPassword,
    });

    if (signInError) {
      return res.status(401).json({ success: false, message: 'Mot de passe actuel incorrect' });
    }

    // Changer le mot de passe via l'API admin
    const { error: updateError } = await supabase.auth.admin.updateUserById(req.user.id, {
      password: newPassword,
    });

    if (updateError) throw updateError;

    // Réinitialiser le flag must_change_password
    await supabase.from('profiles').update({ must_change_password: false }).eq('id', req.user.id);

    res.json({ success: true, message: 'Mot de passe modifié avec succès' });
  } catch (err) {
    console.error('Erreur changement mot de passe:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

/**
 * PUT /api/auth/email
 * Changer son adresse e-mail (max une fois tous les 3 mois)
 */
router.put('/email', authMiddleware, async (req, res) => {
  try {
    const { newEmail, password } = req.body;
    if (!newEmail || !password) {
      return res.status(400).json({ success: false, message: 'Email et mot de passe requis' });
    }

    // Récupérer le profil pour vérifier la date du dernier changement
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('email_changed_at, email')
      .eq('id', req.user.id)
      .single();

    if (profileError) throw profileError;

    // Vérifier la contrainte des 3 mois
    if (profile.email_changed_at) {
      const lastChange = new Date(profile.email_changed_at);
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

      if (lastChange > threeMonthsAgo) {
        const nextAllowedDate = new Date(lastChange);
        nextAllowedDate.setMonth(nextAllowedDate.getMonth() + 3);
        return res.status(429).json({
          success: false,
          message: `Vous pouvez modifier votre email à nouveau le ${nextAllowedDate.toLocaleDateString('fr-FR')}`,
          nextAllowedDate: nextAllowedDate.toISOString()
        });
      }
    }

    // Vérifier que le nouvel email n'est pas déjà utilisé
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', newEmail)
      .single();

    if (existing) {
      return res.status(400).json({ success: false, message: 'Cet email est déjà utilisé par un autre compte' });
    }

    // Vérifier le mot de passe
    const { error: signInError } = await supabaseAuth.auth.signInWithPassword({
      email: req.user.email,
      password,
    });

    if (signInError) {
      return res.status(401).json({ success: false, message: 'Mot de passe incorrect' });
    }

    // Mettre à jour l'email dans Supabase Auth
    const { error: authUpdateError } = await supabase.auth.admin.updateUserById(req.user.id, {
      email: newEmail,
      email_confirm: true,
    });

    if (authUpdateError) throw authUpdateError;

    // Mettre à jour le profil avec le nouvel email et la date de changement
    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update({ email: newEmail, email_changed_at: new Date().toISOString() })
      .eq('id', req.user.id)
      .select()
      .single();

    if (updateError) throw updateError;

    res.json({
      success: true,
      message: 'Adresse email modifiée avec succès',
      user: updatedProfile
    });
  } catch (err) {
    console.error('Erreur changement email:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
});

module.exports = router;
