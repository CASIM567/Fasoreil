const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Token manquant ou invalide' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const { data: user, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', decoded.id)
      .eq('actif', true)
      .single();

    if (error || !user) {
      console.log(`[AUTH ERROR] User ${decoded.id} not found or inactive. Error:`, error);
      return res.status(401).json({ success: false, message: 'Utilisateur introuvable ou inactif' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.log('[AUTH ERROR] JWT Verification failed:', err.message);
    return res.status(401).json({ success: false, message: 'Token invalide ou expiré' });
  }
};

const roleMiddleware = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès refusé. Rôle requis : ${roles.join(' ou ')}`
      });
    }
    next();
  };
};

module.exports = { authMiddleware, roleMiddleware };
