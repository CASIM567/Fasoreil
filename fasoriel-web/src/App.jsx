import { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { supabase } from "./api/supabaseClient";
import { notificationsAPI } from "./api/index";
import LoginPage from "./pages/LoginPage";
import { DashboardAdmin, InterventionsAdmin, ClientsAdmin, TechniciensAdmin, DevisAdmin, ServicesAdmin, SettingsAdmin, SupportChatAdmin } from "./pages/AdminPages";
import { MesMissions, HistoriqueMissions, ChatAdmin } from "./pages/TechnicienPages";
import { MesInterventions, NouvelleDemande, MesDevis, SupportChat } from "./pages/ClientPages";
import ProfilePage from "./pages/ProfilePage";
import { 
  LayoutDashboard, Wrench, Users, HardHat, Wallet, 
  ClipboardList, Calendar, History, FileText, PlusCircle,
  LogOut, Menu, X, CheckCircle, AlertCircle, MessageSquare,
  Bell, ChevronRight, Settings
} from "lucide-react";

const navItems = {
  admin: [
    { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'interventions', label: 'Gestion Interventions', icon: <Wrench className="w-5 h-5" /> },
    { id: 'services', label: 'Catalogue Services', icon: <ClipboardList className="w-5 h-5" /> },
    { id: 'clients', label: 'Clients', icon: <Users className="w-5 h-5" /> },
    { id: 'techniciens', label: 'Techniciens', icon: <HardHat className="w-5 h-5" /> },
    { id: 'devis', label: 'Devis & Paiements', icon: <Wallet className="w-5 h-5" /> },
    { id: 'support-chat', label: 'Messagerie', icon: <MessageSquare className="w-5 h-5 text-primary-600" /> },
    { id: 'settings', label: 'Paramètres', icon: <Settings className="w-5 h-5" /> },
  ],
  technicien: [
    { id: 'mes-missions', label: 'Mes missions', icon: <ClipboardList className="w-5 h-5" /> },
    { id: 'historique', label: 'Historique', icon: <History className="w-5 h-5" /> },
    { id: 'chat-admin', label: 'Chat Admin', icon: <MessageSquare className="w-5 h-5 text-primary-600" /> },
  ],
  client: [
    { id: 'mes-interventions', label: 'Mes interventions', icon: <FileText className="w-5 h-5" /> },
    { id: 'nouvelle-demande', label: 'Nouvelle demande', icon: <PlusCircle className="w-5 h-5" /> },
    { id: 'mes-devis', label: 'Mes devis', icon: <Wallet className="w-5 h-5" /> },
    { id: 'support-chat', label: 'Messagerie', icon: <MessageSquare className="w-5 h-5" /> },
  ],
};

const defaultPages = { admin: 'dashboard', technicien: 'mes-missions', client: 'mes-interventions' };
const roleColors = { admin: 'text-primary-600 bg-primary-50', technicien: 'text-green-600 bg-green-50', client: 'text-orange-600 bg-orange-50' };
const roleLabels = { admin: 'Administrateur', technicien: 'Technicien', client: 'Client' };

function AppContent() {
  const { currentUser, logout } = useAuth();
  const [navigationStack, setNavigationStack] = useState([{ id: 'dashboard' }]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [toast, setToast] = useState(null);

  const activePage = navigationStack[navigationStack.length - 1];

  const navigateTo = (pageId, subId = null) => {
    // Si pageId est un objet (cas de l'appel via window.setActivePage({id, subId}))
    if (typeof pageId === 'object' && pageId !== null) {
      const { id, subId: sId } = pageId;
      if (sId) {
        setNavigationStack([...navigationStack, { id, subId: sId }]);
      } else {
        setNavigationStack([{ id }]);
      }
      return;
    }

    if (subId) {
      setNavigationStack([...navigationStack, { id: pageId, subId }]);
    } else {
      setNavigationStack([{ id: pageId }]);
    }
  };

  const goBack = () => {
    if (navigationStack.length > 1) {
      setNavigationStack(navigationStack.slice(0, -1));
    }
  };

  const fetchNotifs = async () => {
    try {
      const res = await notificationsAPI.getAll();
      const unread = res.data.notifications.filter(n => !n.lu).length;
      setUnreadNotifs(unread);
    } catch (err) {
      console.error(err);
    }
  };

  const triggerNativeNotification = (notif) => {
    const pushEnabled = localStorage.getItem('fasoriel_push_notifs') !== 'false';
    if (!pushEnabled || !("Notification" in window)) return;

    if (Notification.permission === "granted") {
      new Notification(notif.titre, {
        body: notif.message,
        icon: "/favicon.ico"
      });
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission();
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchNotifs();
      const channel = supabase
        .channel(`user-notifs-${currentUser.id}`)
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'notifications',
          filter: `user_id=eq.${currentUser.id}`
        }, (payload) => {
          fetchNotifs();
          if (payload.eventType === 'INSERT') {
            triggerNativeNotification(payload.new);
          }
        })
        .subscribe();
      const handleRefresh = () => fetchNotifs();
      window.addEventListener('fasoriel_notifs_changed', handleRefresh);

      return () => { 
        supabase.removeChannel(channel);
        window.removeEventListener('fasoriel_notifs_changed', handleRefresh);
      };
    }
  }, [currentUser?.id]);

  useEffect(() => {
    // Initialisation du mode sombre
    const isDark = localStorage.getItem('fasoriel_dark_mode') === 'true';
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    if (currentUser) {
      setNavigationStack([{ id: defaultPages[currentUser.role] || 'dashboard' }]);
    }
  }, [currentUser?.id, currentUser?.role]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // On expose showToast et navigateTo via window pour l'utiliser partout facilement
  window.showToast = showToast;
  window.setActivePage = navigateTo;

  if (!currentUser) return <LoginPage />;

  const items = navItems[currentUser.role] || [];
  const themeClass = roleColors[currentUser.role] || 'text-blue-600 bg-blue-50';

  if (!activePage) return <div className="flex h-screen items-center justify-center">Chargement...</div>;
  
  const pages = {
    'dashboard': <DashboardAdmin setActivePage={navigateTo} />,
    'interventions': <InterventionsAdmin setActivePage={navigateTo} activePage={activePage} />,
    'services': <ServicesAdmin />,
    'clients': <ClientsAdmin setActivePage={navigateTo} activePage={activePage} />,
    'techniciens': <TechniciensAdmin setActivePage={navigateTo} activePage={activePage} />,
    'devis': <DevisAdmin />,
    'settings': <SettingsAdmin />,
    'mes-missions': <MesMissions />,
    'historique': <HistoriqueMissions />,
    'chat-admin': <ChatAdmin />,
    'mes-interventions': <MesInterventions />,
    'nouvelle-demande': <NouvelleDemande setActivePage={navigateTo} />,
    'mes-devis': <MesDevis />,
    'support-chat': currentUser.role === 'admin' ? <SupportChatAdmin /> : <SupportChat />,
    'profile': <ProfilePage navigationStack={navigationStack} navigateTo={navigateTo} goBack={goBack} />
  };

  const currentItem = items.find(i => i.id === activePage.id);

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-slate-950 font-sans transition-colors duration-500">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 z-[9999] animate-in slide-in-from-right-10 duration-300">
          <div className={`px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border ${
            toast.type === 'success' ? 'bg-green-600 border-green-500 text-white' : 
            toast.type === 'error' ? 'bg-red-600 border-red-500 text-white' : 
            'bg-slate-900 border-slate-800 text-white'
          }`}>
            {toast.type === 'success' ? <CheckCircle className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
            <p className="font-bold">{toast.message}</p>
          </div>
        </div>
      )}

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-gray-900/50 z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:sticky top-0 z-50 h-screen w-72 bg-white dark:bg-slate-950 border-r border-gray-200 dark:border-slate-800
        flex flex-col p-5 transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between mb-8 px-2">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xl font-extrabold text-primary-900 tracking-tight">FASO RIEL</span>
          </div>
          <button className="lg:hidden text-gray-500" onClick={() => setIsMobileMenuOpen(false)}>
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* User Profile Card */}
        <button 
          onClick={() => { navigateTo('profile'); setIsMobileMenuOpen(false); }}
          className={`flex items-center w-full text-left gap-3 bg-gray-50 dark:bg-slate-900 rounded-2xl p-4 mb-6 border border-gray-100 dark:border-slate-800 transition-all hover:bg-white dark:hover:bg-slate-800 hover:shadow-md group ${activePage.id === 'profile' ? 'ring-2 ring-primary-500 bg-white dark:bg-slate-800' : ''}`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 transition-transform group-hover:scale-110 overflow-hidden ${themeClass}`}>
            {currentUser.avatar_url ? (
              <img src={currentUser.avatar_url} alt="Profil" className="w-full h-full object-cover" />
            ) : (
              ((currentUser.name || currentUser.nom || 'U').split(' ').map(n => n[0]).join('').slice(0, 2))
            )}
          </div>
          <div className="overflow-hidden flex-1">
            <div className="text-sm font-bold text-gray-900 dark:text-white truncate">
              {currentUser.name || `${currentUser.prenom || ''} ${currentUser.nom || ''}`.trim()}
            </div>
            <div className={`text-xs font-semibold ${themeClass.split(' ')[0]}`}>
              {roleLabels[currentUser.role] || 'Utilisateur'}
            </div>
          </div>
          {unreadNotifs > 0 ? (
            <div className="bg-red-500 text-white text-[10px] font-black h-5 min-w-[20px] px-1.5 rounded-full flex items-center justify-center animate-bounce shadow-lg shadow-red-200">
              {unreadNotifs}
            </div>
          ) : (
            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
          )}
        </button>

        {/* Navigation */}
        <nav className="flex flex-col gap-1.5 flex-1 overflow-y-auto">
          {items.map(item => {
            const isActive = activePage.id === item.id;
            return (
              <button 
                key={item.id} 
                onClick={() => {
                  navigateTo(item.id);
                  setIsMobileMenuOpen(false);
                }} 
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm
                  ${isActive 
                    ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 shadow-sm border border-primary-100/50 dark:border-primary-800/50' 
                    : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-900 hover:text-gray-900 dark:hover:text-white'
                  }
                `}
              >
                <span className={isActive ? 'text-primary-600' : 'text-gray-400'}>{item.icon}</span>
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="pt-6 mt-6 border-t border-gray-100 dark:border-slate-800">
          <button 
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all font-bold text-sm w-full"
          >
            <LogOut className="w-5 h-5" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header */}
        <header className="bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-sm transition-all duration-500">
          <div className="flex items-center gap-4">
            {navigationStack.length > 1 ? (
              <button 
                onClick={goBack}
                className="p-2 -ml-2 text-gray-600 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all active:scale-90"
              >
                <ChevronRight className="w-6 h-6 rotate-180" />
              </button>
            ) : (
              <button 
                className="lg:hidden p-2 -ml-2 text-gray-600 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                onClick={() => setIsMobileMenuOpen(true)}
              >
                <Menu className="w-6 h-6" />
              </button>
            )}
            <div className="flex flex-col">
              <h1 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
                <span className="hidden sm:inline-block text-gray-400">{currentItem?.icon}</span> 
                {currentItem?.label || (activePage.id === 'profile' ? 'Mon Compte' : 'Faso Riel')}
              </h1>
              {activePage.subId && (
                <div className="text-[10px] font-bold text-primary-600 uppercase tracking-widest -mt-1">
                   {activePage.subId}
                </div>
              )}
            </div>
          </div>
          
          <div className={`px-4 py-1.5 rounded-full text-xs font-bold border ${themeClass.replace('bg-', 'border-').replace('50', '200')} ${themeClass}`}>
            {roleLabels[currentUser.role]}
          </div>
        </header>

        {/* Page Content - Rendu instantané de toutes les pages */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
           {[...items, { id: 'profile' }].map(item => (
             <div 
               key={item.id} 
               className="h-full"
               style={{ display: activePage.id === item.id ? 'block' : 'none' }}
             >
               {pages[item.id]}
             </div>
           ))}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
