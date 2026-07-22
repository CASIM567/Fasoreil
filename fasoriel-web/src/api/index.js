import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Système de cache simple pour accélérer la navigation
const cache = new Map();
const CACHE_DURATION = 30000; // 30 secondes

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fasoriel_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  
  // Si c'est une requête GET, on vérifie le cache
  const method = config.method ? config.method.toLowerCase() : '';
  if (method === 'get') {
    const cached = cache.get(config.url + JSON.stringify(config.params || {}));
    if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
      config.adapter = () => Promise.resolve({
        data: cached.data,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        request: {}
      });
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const method = response.config.method ? response.config.method.toLowerCase() : '';
    // On met en cache les réponses GET réussies
    if (method === 'get') {
      cache.set(response.config.url + JSON.stringify(response.config.params || {}), {
        data: response.data,
        timestamp: Date.now()
      });
    }
    // On vide le cache lors des modifications (POST, PUT, DELETE) pour éviter les données périmées
    if (['post', 'put', 'delete'].includes(method)) {
      cache.clear();
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('fasoriel_token');
      localStorage.removeItem('fasoriel_user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ─── AUTH ─────────────────────────────────────────────────────────────
export const authAPI = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }),
  register: (data) =>
    api.post('/auth/register', data),
  googleLogin: (idToken, accessToken) =>
    api.post('/auth/google', { idToken, accessToken }),
  me: () =>
    api.get('/auth/me'),
  updateProfile: (data) =>
    api.put('/auth/me', data),
  updatePassword: (currentPassword, newPassword) =>
    api.put('/auth/password', { currentPassword, newPassword }),
  updateEmail: (newEmail, password) =>
    api.put('/auth/email', { newEmail, password }),
};

// ─── INTERVENTIONS ────────────────────────────────────────────────────
export const interventionsAPI = {
  getAll: () =>
    api.get('/interventions'),
  getOne: (id) =>
    api.get(`/interventions/${id}`),
  create: (data) =>
    api.post('/interventions', data),
  update: (id, data) =>
    api.put(`/interventions/${id}`, data),
  delete: (id) =>
    api.delete(`/interventions/${id}`),
  sendMessage: (id, text) =>
    api.post(`/interventions/${id}/message`, { text }),
};

// ─── SERVICES ─────────────────────────────────────────────────────────
export const servicesAPI = {
  getAll: () =>
    api.get('/services'),
  create: (data) =>
    api.post('/services', data),
  update: (id, data) =>
    api.put(`/services/${id}`, data),
};

// ─── USERS ────────────────────────────────────────────────────────────
export const usersAPI = {
  getAll: (role) =>
    api.get('/users', { params: { role } }),
  getOne: (id) =>
    api.get(`/users/${id}`),
  update: (id, data) =>
    api.put(`/users/${id}`, data),
  createTechnicien: (data) =>
    api.post('/users/technicien', data),
  resetTechPassword: (id, newPassword) =>
    api.put(`/users/${id}/reset-password`, { newPassword }),
  getCompanySettings: () =>
    api.get('/users/company/settings'),
  getPublicCompanySettings: () =>
    api.get('/users/company/settings/public'),
  updateCompanySettings: (data) =>
    api.put('/users/company/settings', data),
};

// ─── DEVIS ────────────────────────────────────────────────────────────
export const devisAPI = {
  getAll: () =>
    api.get('/devis'),
  create: (data) =>
    api.post('/devis', data),
  enregistrerPaiement: (id, montant_paye) =>
    api.put(`/devis/${id}/paiement`, { montant_paye }),
  clientPaiement: (id, montant_paye) =>
    api.put(`/devis/${id}/client-paiement`, { montant_paye }),
};

// ─── PAIEMENTS (CINETPAY) ─────────────────────────────────────────────
export const paymentsAPI = {
  initPayment: (data) =>
    api.post('/payments/init', data),
  simulateWebhook: (data) =>
    api.post('/payments/simulate-webhook', data),
};

// ─── NOTIFICATIONS ────────────────────────────────────────────────────
export const notificationsAPI = {
  getAll: () =>
    api.get('/notifications'),
  marquerLu: (id) =>
    api.put(`/notifications/${id}/lu`),
  marquerToutLu: () =>
    api.put('/notifications/marquer-tout-lu'),
};

// ─── MESSAGES DIRECTS ─────────────────────────────────────────────────
export const messagesAPI = {
  getDiscussion: (userId) =>
    api.get(`/messages/${userId}`),
  sendMessage: (data) =>
    api.post('/messages', data),
  getRecentContacts: () =>
    api.get('/messages/recent/contacts'),
};

export default api;
