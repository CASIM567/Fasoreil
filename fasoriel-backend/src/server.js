require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/auth');
const interventionRoutes = require('./routes/interventions');
const messageRoutes = require('./routes/messages');
const paymentRoutes = require('./routes/payments');
const { routerUsers, routerServices, routerDevis, routerNotifications } = require('./routes/others');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── SÉCURITÉ & MIDDLEWARE ────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173', // Pour Vite si besoin
    'http://127.0.0.1:5173',
    process.env.CLIENT_URL
  ].filter(Boolean),
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Logger spécial pour les erreurs 403
app.use((req, res, next) => {
  const originalStatus = res.status;
  res.status = function(code) {
    if (code === 403) {
      console.log(`[FORBIDDEN] 403 on ${req.method} ${req.originalUrl}`);
      console.trace('Trace de l\'erreur 403 :');
    }
    return originalStatus.apply(res, arguments);
  };
  next();
});

// ─── ROUTES ───────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/interventions', interventionRoutes);
app.use('/api/users', routerUsers);
app.use('/api/services', routerServices);
app.use('/api/devis', routerDevis);
app.use('/api/notifications', routerNotifications);
app.use('/api/messages', messageRoutes);
app.use('/api/payments', paymentRoutes);

// ─── ROUTE DE SANTÉ ───────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'FASO RIEL API opérationnelle',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: [
      'POST /api/auth/login',
      'POST /api/auth/register',
      'GET  /api/auth/me',
      'GET  /api/interventions',
      'POST /api/interventions',
      'PUT  /api/interventions/:id',
      'GET  /api/users',
      'GET  /api/services',
      'POST /api/devis',
      'GET  /api/notifications',
    ]
  });
});

// ─── ROUTE RACINE ───────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Bienvenue sur l\'API FASO RIEL. Accédez à /api/health pour voir l\'état du serveur.'
  });
});

// ─── ROUTE 404 ────────────────────────────────────────────────────────
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} introuvable` });
});

// ─── GESTION ERREURS GLOBALES ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Erreur globale:', err.stack);
  res.status(500).json({ success: false, message: 'Erreur interne du serveur' });
});

// ─── DÉMARRAGE ────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════╗
║     FASO RIEL API - v1.0.0          ║
║     Serveur : http://localhost:${PORT}  ║
║     Santé   : /api/health           ║
╚══════════════════════════════════════╝
  `);
});

module.exports = app;
