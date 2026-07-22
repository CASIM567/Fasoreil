import { createContext, useContext, useState, useEffect } from "react";
import { authAPI } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('fasoriel_token');
    const savedUser = localStorage.getItem('fasoriel_user');
    if (token && savedUser) {
      setCurrentUser(JSON.parse(savedUser));
      authAPI.me()
        .then(res => setCurrentUser(res.data.user))
        .catch(() => {
          localStorage.removeItem('fasoriel_token');
          localStorage.removeItem('fasoriel_user');
          setCurrentUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    try {
      setError('');
      const res = await authAPI.login(email, password);
      const { token, user } = res.data;
      localStorage.setItem('fasoriel_token', token);
      localStorage.setItem('fasoriel_user', JSON.stringify(user));
      setCurrentUser(user);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Email ou mot de passe incorrect');
      return false;
    }
  };

  const loginWithGoogle = async (idToken, accessToken) => {
    try {
      setError('');
      const res = await authAPI.googleLogin(idToken, accessToken);
      const { token, user } = res.data;
      localStorage.setItem('fasoriel_token', token);
      localStorage.setItem('fasoriel_user', JSON.stringify(user));
      setCurrentUser(user);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Échec de la connexion avec Google');
      return false;
    }
  };

  const register = async (data) => {
    try {
      setError('');
      const res = await authAPI.register(data);
      const { token, user } = res.data;
      localStorage.setItem('fasoriel_token', token);
      localStorage.setItem('fasoriel_user', JSON.stringify(user));
      setCurrentUser(user);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'inscription');
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('fasoriel_token');
    localStorage.removeItem('fasoriel_user');
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ currentUser, login, loginWithGoogle, register, logout, error, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
