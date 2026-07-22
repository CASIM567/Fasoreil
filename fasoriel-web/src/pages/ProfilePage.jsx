import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../api/supabaseClient";
import { authAPI, notificationsAPI } from "../api";
import { 
  User, Shield, CheckCircle, 
  Camera, Loader2, Bell,
  Moon, Sun, Lock, ChevronRight, Save, AtSign,
  LogOut, BellRing, Palette, Trash2, Check, Inbox
} from "lucide-react";

export default function ProfilePage({ navigationStack, navigateTo, goBack }) {
  const { currentUser, logout } = useAuth();
  const activePage = navigationStack[navigationStack.length - 1];
  const subId = activePage.subId;

  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    nom: currentUser?.nom || '',
    prenom: currentUser?.prenom || '',
    telephone: currentUser?.telephone || '',
    adresse: currentUser?.adresse || '',
    specialite: currentUser?.specialite || ''
  });

  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new: '',
    confirm: ''
  });

  const [emailForm, setEmailForm] = useState({
    newEmail: '',
    password: ''
  });

  const [notifications, setNotifications] = useState([]);
  const [notifsLoading, setNotifsLoading] = useState(false);

  // Calcul de la restriction 3 mois
  const emailChangedAt = currentUser?.email_changed_at;
  const canChangeEmail = (() => {
    if (!emailChangedAt) return { allowed: true, nextDate: null };
    const last = new Date(emailChangedAt);
    const next = new Date(last);
    next.setMonth(next.getMonth() + 3);
    return { allowed: new Date() >= next, nextDate: next };
  })();

  // Preferences states
  const [prefs, setPrefs] = useState({
    darkMode: localStorage.getItem('fasoriel_dark_mode') === 'true',
    pushNotifs: localStorage.getItem('fasoriel_push_notifs') !== 'false'
  });

  const toggleDarkMode = () => {
    const newVal = !prefs.darkMode;
    setPrefs({ ...prefs, darkMode: newVal });
    localStorage.setItem('fasoriel_dark_mode', newVal);
    document.documentElement.classList.toggle('dark', newVal);
  };

  const togglePushNotifs = () => {
    const newVal = !prefs.pushNotifs;
    if (newVal && Notification.permission !== "granted") {
      Notification.requestPermission().then(permission => {
        if (permission === "granted") {
          setPrefs({ ...prefs, pushNotifs: true });
          localStorage.setItem('fasoriel_push_notifs', 'true');
        } else {
          window.showToast("Vous devez autoriser les notifications dans votre navigateur.", "error");
        }
      });
    } else {
      setPrefs({ ...prefs, pushNotifs: newVal });
      localStorage.setItem('fasoriel_push_notifs', newVal);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploading(true);
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = async () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 256;
          const MAX_HEIGHT = 256;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          // Compresser à 70% pour un fichier d'environ 15 KB
          const dataUrl = canvas.toDataURL("image/jpeg", 0.7);

          try {
            const res = await authAPI.updateProfile({ avatar_url: dataUrl });
            if (res.data.success) {
              const updatedUser = { ...currentUser, avatar_url: dataUrl };
              localStorage.setItem('fasoriel_user', JSON.stringify(updatedUser));
              window.showToast("Photo de profil mise à jour !");
              window.location.reload();
            }
          } catch (apiErr) {
            console.error(apiErr);
            window.showToast("Erreur lors de la sauvegarde du profil", "error");
          }
        };
      };
    } catch (err) {
      console.error(err);
      window.showToast("Erreur lors du traitement de la photo de profil", "error");
    } finally {
      setUploading(false);
    }
  };

  const loadNotifications = async () => {
    try {
      setNotifsLoading(true);
      const res = await notificationsAPI.getAll();
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error(err);
    } finally {
      setNotifsLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await notificationsAPI.marquerLu(id);
      setNotifications(notifications.map(n => n.id === id ? { ...n, lu: true } : n));
    } catch (err) {
      console.error(err);
    } finally {
      window.dispatchEvent(new CustomEvent('fasoriel_notifs_changed'));
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationsAPI.marquerToutLu();
      setNotifications(notifications.map(n => ({ ...n, lu: true })));
      window.showToast("Toutes les notifications sont marquées comme lues");
    } catch (err) {
      console.error(err);
    } finally {
      window.dispatchEvent(new CustomEvent('fasoriel_notifs_changed'));
    }
  };

  useEffect(() => {
    if (subId === 'Notifications') {
      loadNotifications();
      // Supprimé : Le marquage automatique comme lu a été retiré pour permettre 
      // de voir clairement les notifications récentes non lues dans l'historique.
    }
  }, [subId]);

  const handleUpdateAccount = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.updateProfile(formData);
      if (res.data.success) {
        const updatedUser = { ...currentUser, ...formData, updated_at: new Date().toISOString() };
        localStorage.setItem('fasoriel_user', JSON.stringify(updatedUser));
        window.showToast("Compte mis à jour avec succès !");
      }
    } catch (err) {
      window.showToast("Erreur lors de la mise à jour.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.new !== passwordForm.confirm) {
      window.showToast("Les mots de passe ne correspondent pas.", "error");
      return;
    }
    setLoading(true);
    try {
      await authAPI.updatePassword(passwordForm.current, passwordForm.new);
      // Effacer le flag must_change_password dans le localStorage
      const updatedUser = { ...currentUser, must_change_password: false };
      localStorage.setItem('fasoriel_user', JSON.stringify(updatedUser));
      window.showToast("Mot de passe modifié !");
      setPasswordForm({ current: '', new: '', confirm: '' });
      goBack();
    } catch (err) {
      const msg = err.response?.data?.message || "Ancien mot de passe incorrect.";
      window.showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    if (!canChangeEmail.allowed) return;
    setLoading(true);
    try {
      const res = await authAPI.updateEmail(emailForm.newEmail, emailForm.password);
      if (res.data.success) {
        const updatedUser = { ...currentUser, email: emailForm.newEmail, email_changed_at: new Date().toISOString() };
        localStorage.setItem('fasoriel_user', JSON.stringify(updatedUser));
        window.showToast("Adresse email modifiée avec succès !");
        setEmailForm({ newEmail: '', password: '' });
        goBack();
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Erreur lors de la modification de l'email.";
      window.showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  // ─── RENDERS ──────────────────────────────────────────────────────────

  const renderMainMenu = () => (
    <div className="space-y-8 animate-slide-up">
      {/* Bannière alerte changement de mot de passe */}
      {currentUser?.must_change_password && (
        <div className="flex items-start gap-4 p-5 bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-300 dark:border-amber-700 rounded-3xl shadow-lg shadow-amber-100/50 dark:shadow-none">
          <div className="w-10 h-10 bg-amber-500 rounded-2xl flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-black text-amber-800 dark:text-amber-300">Action requise — Sécurité</p>
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mt-0.5 leading-relaxed">
              Votre mot de passe a été réinitialisé par un administrateur. Veuillez le modifier dès maintenant pour sécuriser votre compte.
            </p>
            <button
              onClick={() => navigateTo('profile', 'Sécurité')}
              className="mt-3 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all inline-flex items-center gap-2"
            >
              <Lock className="w-3 h-3" /> Changer mon mot de passe
            </button>
          </div>
        </div>
      )}

      {/* Profile Header Card */}
      <div className="premium-card p-8 flex flex-col items-center text-center">
        <div className="relative group/avatar mb-6">
          <div className="w-28 h-28 rounded-full border-4 border-slate-50 dark:border-slate-800 overflow-hidden shadow-2xl transition-transform group-hover/avatar:scale-105 duration-500">
            <img 
              src={currentUser?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.nom}`} 
              alt="Profile" 
              className="w-full h-full object-cover"
            />
          </div>
          <label className="absolute bottom-1 right-1 w-9 h-9 bg-blue-600 text-white rounded-full flex items-center justify-center cursor-pointer shadow-xl hover:scale-110 transition-all border-4 border-white dark:border-slate-900">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} />
          </label>
        </div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">{currentUser?.prenom} {currentUser?.nom}</h2>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">{currentUser?.email}</p>
      </div>

      {/* Settings Groups */}
      <div className="space-y-4">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest ml-4">Général</h3>
        <div className="premium-card overflow-hidden divide-y divide-slate-50 dark:divide-slate-800">
          <button onClick={() => navigateTo('profile', 'Mes Informations')} className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group text-left">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center"><User className="w-5 h-5" /></div>
              <span className="font-bold text-slate-700 dark:text-slate-200">Mon Profil</span>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
          </button>
          
          <button onClick={() => navigateTo('profile', 'Apparence')} className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group text-left">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 flex items-center justify-center"><Palette className="w-5 h-5" /></div>
              <span className="font-bold text-slate-700 dark:text-slate-200">Apparence & Thème</span>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest ml-4 mt-8">Sécurité & Alertes</h3>
        <div className="premium-card overflow-hidden divide-y divide-slate-50 dark:divide-slate-800">
          <button onClick={() => navigateTo('profile', 'Email')} className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group text-left">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-900/30 text-orange-600 flex items-center justify-center"><AtSign className="w-5 h-5" /></div>
              <div>
                <span className="font-bold text-slate-700 dark:text-slate-200">Adresse Email</span>
                {!canChangeEmail.allowed && (
                  <p className="text-[10px] text-orange-500 font-bold mt-0.5">Modifiable le {canChangeEmail.nextDate?.toLocaleDateString('fr-FR')}</p>
                )}
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
          </button>

          <button onClick={() => navigateTo('profile', 'Sécurité')} className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group text-left">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-600 flex items-center justify-center"><Shield className="w-5 h-5" /></div>
              <span className="font-bold text-slate-700 dark:text-slate-200">Mot de passe</span>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
          </button>
          
          <button onClick={() => navigateTo('profile', 'Notifications')} className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group text-left">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center"><BellRing className="w-5 h-5" /></div>
              <span className="font-bold text-slate-700 dark:text-slate-200">Notifications Push</span>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <div className="pt-8">
          <button onClick={logout} className="w-full flex items-center justify-center gap-3 p-5 text-red-600 font-black text-xs uppercase tracking-widest hover:bg-red-50 dark:hover:bg-red-950/20 rounded-2xl transition-colors">
            <LogOut className="w-5 h-5" /> Déconnexion
          </button>
        </div>
      </div>
    </div>
  );

  const renderPersonalInfo = () => (
    <div className="animate-slide-in-right space-y-8">
      <div className="premium-card p-8 sm:p-10">
        <form onSubmit={handleUpdateAccount} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Prénom</label>
              <input 
                value={formData.prenom}
                onChange={e => setFormData({...formData, prenom: e.target.value})}
                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nom</label>
              <input 
                value={formData.nom}
                onChange={e => setFormData({...formData, nom: e.target.value})}
                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Téléphone</label>
              <input 
                value={formData.telephone}
                onChange={e => setFormData({...formData, telephone: e.target.value})}
                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Adresse</label>
              <input 
                value={formData.adresse}
                onChange={e => setFormData({...formData, adresse: e.target.value})}
                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
              />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-3 mt-6">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />} Enregistrer les modifications
          </button>
        </form>
      </div>
    </div>
  );

  const renderEmail = () => (
    <div className="animate-slide-in-right space-y-6">
      {/* Carte info email actuel */}
      <div className="premium-card p-6 flex items-center gap-4">
        <div className="w-12 h-12 bg-orange-50 dark:bg-orange-900/20 text-orange-600 rounded-2xl flex items-center justify-center shrink-0">
          <AtSign className="w-6 h-6" />
        </div>
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email actuel</p>
          <p className="font-black text-slate-900 dark:text-white mt-0.5">{currentUser.email}</p>
        </div>
      </div>

      {!canChangeEmail.allowed ? (
        /* Blocage 3 mois */
        <div className="premium-card p-8 text-center">
          <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <AtSign className="w-8 h-8 text-orange-500" />
          </div>
          <h4 className="font-black text-slate-900 dark:text-white text-lg mb-2">Modification temporairement bloquée</h4>
          <p className="text-slate-500 font-medium text-sm leading-relaxed">
            Pour des raisons de sécurité, vous ne pouvez modifier votre email qu'une seule fois tous les 3 mois.
          </p>
          <div className="mt-6 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-2xl">
            <p className="text-xs font-black text-orange-600 uppercase tracking-widest">Prochain changement autorisé</p>
            <p className="text-xl font-black text-orange-700 dark:text-orange-400 mt-1">
              {canChangeEmail.nextDate?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>
      ) : (
        /* Formulaire de changement */
        <div className="premium-card p-8 sm:p-10">
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl mb-8 flex items-start gap-3">
            <Lock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-xs font-bold text-blue-700 dark:text-blue-400 leading-relaxed">
              Pour des raisons de sécurité, confirmez votre mot de passe actuel. Cette modification ne peut être effectuée qu'une fois tous les 3 mois.
            </p>
          </div>
          <form onSubmit={handleUpdateEmail} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nouvelle adresse email</label>
              <input
                required
                type="email"
                value={emailForm.newEmail}
                onChange={e => setEmailForm({...emailForm, newEmail: e.target.value})}
                placeholder="nouveau@email.com"
                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500/20 outline-none transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Confirmer avec votre mot de passe</label>
              <input
                required
                type="password"
                value={emailForm.password}
                onChange={e => setEmailForm({...emailForm, password: e.target.value})}
                placeholder="••••••••"
                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500/20 outline-none transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white font-black rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-3 mt-4"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Confirmer la modification
            </button>
          </form>
        </div>
      )}
    </div>
  );

  const renderSecurity = () => (
    <div className="animate-slide-in-right space-y-8">
      <div className="premium-card p-8 sm:p-10">
        <div className="flex items-center gap-4 mb-10">
          <div className="w-12 h-12 bg-red-50 dark:bg-red-900/20 text-red-600 rounded-2xl flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-black text-slate-900 dark:text-white tracking-tight">Mot de passe</h4>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Modifiable à tout moment</p>
          </div>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Mot de passe actuel</label>
            <input required type="password" value={passwordForm.current} onChange={e => setPasswordForm({...passwordForm, current: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none" />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nouveau mot de passe</label>
            <input required type="password" value={passwordForm.new} onChange={e => setPasswordForm({...passwordForm, new: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none" />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Confirmer le mot de passe</label>
            <input required type="password" value={passwordForm.confirm} onChange={e => setPasswordForm({...passwordForm, confirm: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full mt-6 flex items-center justify-center gap-3">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Mettre à jour le mot de passe
          </button>
        </form>
      </div>
    </div>
  );

  const renderApparence = () => (
    <div className="animate-slide-in-right space-y-8">
      <div className="premium-card p-8 sm:p-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-5">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-colors ${prefs.darkMode ? 'bg-slate-900 text-amber-400' : 'bg-amber-100 text-amber-600'}`}>
              {prefs.darkMode ? <Moon className="w-7 h-7" /> : <Sun className="w-7 h-7" />}
            </div>
            <div>
              <h4 className="font-black text-slate-900 dark:text-white">Mode Sombre</h4>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Économise la batterie et vos yeux</p>
            </div>
          </div>
          <button onClick={toggleDarkMode} className={`w-14 h-7 rounded-full relative transition-all duration-300 p-1 ${prefs.darkMode ? 'bg-blue-600' : 'bg-slate-200'}`}>
            <div className={`w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300 ${prefs.darkMode ? 'translate-x-7' : 'translate-x-0'}`}></div>
          </button>
        </div>
      </div>
    </div>
  );

  const renderNotifications = () => (
    <div className="animate-slide-in-right space-y-8 pb-20">
      {/* Configuration */}
      <div className="premium-card p-8 sm:p-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-5">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-colors ${prefs.pushNotifs ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
              <BellRing className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-black text-slate-900 dark:text-white">Alertes en temps réel</h4>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Notifications Push</p>
            </div>
          </div>
          <button onClick={togglePushNotifs} className={`w-14 h-7 rounded-full relative transition-all duration-300 p-1 ${prefs.pushNotifs ? 'bg-indigo-600' : 'bg-slate-200'}`}>
            <div className={`w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300 ${prefs.pushNotifs ? 'translate-x-7' : 'translate-x-0'}`}></div>
          </button>
        </div>
      </div>

      {/* Liste des notifications */}
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
           <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest">Historique récent</h4>
           {notifications.some(n => !n.lu) && (
             <button 
               onClick={markAllAsRead}
               className="text-[10px] font-black text-primary-600 uppercase tracking-widest hover:underline flex items-center gap-1"
             >
               <Check className="w-3 h-3" /> Tout marquer comme lu
             </button>
           )}
        </div>

        {notifsLoading ? (
          <div className="py-20 text-center">
            <Loader2 className="w-8 h-8 text-primary-600 animate-spin mx-auto mb-4" />
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Chargement de vos messages...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="premium-card p-20 text-center flex flex-col items-center">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
               <Inbox className="w-10 h-10 text-slate-200" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Tout est à jour</h3>
            <p className="text-slate-500 mt-2">Vous n'avez aucune notification pour le moment.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map(n => (
              <div 
                key={n.id} 
                onClick={() => !n.lu && markAsRead(n.id)}
                className={`premium-card p-6 flex items-start gap-5 transition-all cursor-pointer border-l-4 ${n.lu ? ((new Date() - new Date(n.created_at)) < 24 * 60 * 60 * 1000 ? 'border-l-slate-200 dark:border-l-slate-700 opacity-95 bg-slate-50/30 dark:bg-slate-800/10' : 'border-transparent opacity-60') : 'border-primary-500 bg-primary-50/10 dark:bg-primary-900/5 ring-1 ring-primary-100 dark:ring-primary-800'}`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${n.lu ? 'bg-slate-100 dark:bg-slate-800 text-slate-400' : 'bg-primary-100 dark:bg-primary-900 text-primary-600'}`}>
                  {n.lu ? <Bell className="w-5 h-5" /> : <BellRing className="w-5 h-5 animate-pulse" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <h5 className={`font-black text-sm truncate ${n.lu ? 'text-slate-600 dark:text-slate-400' : 'text-slate-900 dark:text-white'}`}>{n.titre}</h5>
                    <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap ml-4">{new Date(n.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{n.message}</p>
                </div>
                {!n.lu && <div className="w-2 h-2 rounded-full bg-primary-500 mt-2"></div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto py-8">
      {!subId && renderMainMenu()}
      {subId === 'Mes Informations' && renderPersonalInfo()}
      {subId === 'Email' && renderEmail()}
      {subId === 'Sécurité' && renderSecurity()}
      {subId === 'Apparence' && renderApparence()}
      {subId === 'Notifications' && renderNotifications()}
    </div>
  );
}
