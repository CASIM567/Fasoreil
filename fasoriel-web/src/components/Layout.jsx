import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const navItems = {
  admin: [
    { id: 'dashboard', label: 'Tableau de bord', icon: '📊' },
    { id: 'interventions', label: 'Interventions', icon: '🔧' },
    { id: 'clients', label: 'Clients', icon: '👥' },
    { id: 'techniciens', label: 'Techniciens', icon: '👷' },
    { id: 'devis', label: 'Devis & Paiements', icon: '💰' },
  ],
  technicien: [
    { id: 'mes-missions', label: 'Mes missions', icon: '📋' },
    { id: 'planning', label: 'Mon planning', icon: '📅' },
  ],
  client: [
    { id: 'mes-demandes', label: 'Mes demandes', icon: '📝' },
    { id: 'nouvelle-demande', label: 'Nouvelle demande', icon: '➕' },
    { id: 'mes-devis', label: 'Mes devis', icon: '📄' },
  ],
};

export default function Layout({ activePage, setActivePage }) {
  const { currentUser, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const items = navItems[currentUser.role] || [];

  const roleColors = { admin: '#1a3a6e', technicien: '#27ae60', client: '#e67e22' };
  const roleLabels = { admin: 'Administrateur', technicien: 'Technicien', client: 'Client' };
  const color = roleColors[currentUser.role];

  return (
    <div style={styles.wrap}>
      {/* Sidebar desktop */}
      <aside style={{ ...styles.sidebar, '--accent': color }}>
        <div style={styles.logoWrap}>
          <div style={{ ...styles.logoDot, background: '#27ae60' }}></div>
          <span style={styles.logoText}>FASO RIEL</span>
        </div>

        <div style={styles.userCard}>
          <div style={{ ...styles.avatar, background: color }}>
            {currentUser.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          <div>
            <div style={styles.userName}>{currentUser.name}</div>
            <div style={{ ...styles.userRole, color }}>{roleLabels[currentUser.role]}</div>
          </div>
        </div>

        <nav style={styles.nav}>
          {items.map(item => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              style={{
                ...styles.navItem,
                ...(activePage === item.id ? { ...styles.navItemActive, background: color + '18', color } : {})
              }}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <button onClick={logout} style={styles.logoutBtn}>
          <span>🚪</span> Déconnexion
        </button>
      </aside>

      {/* Main content */}
      <main style={styles.main}>
        <div style={styles.topbar}>
          <div style={styles.topbarTitle}>
            {items.find(i => i.id === activePage)?.icon} {items.find(i => i.id === activePage)?.label}
          </div>
          <div style={styles.topbarRight}>
            <span style={{ ...styles.roleBadge, background: color + '20', color }}>
              {roleLabels[currentUser.role]}
            </span>
          </div>
        </div>
        <div style={styles.content}>
          {/* Page content injected here */}
        </div>
      </main>
    </div>
  );
}

const styles = {
  wrap: { display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif", background: '#f4f6fb' },
  sidebar: { width: '240px', background: '#fff', borderRight: '1px solid #e8ecf4', display: 'flex', flexDirection: 'column', padding: '24px 16px', flexShrink: 0 },
  logoWrap: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', paddingLeft: '8px' },
  logoDot: { width: '10px', height: '10px', borderRadius: '50%' },
  logoText: { fontSize: '18px', fontWeight: '700', color: '#1a3a6e', letterSpacing: '1px' },
  userCard: { display: 'flex', alignItems: 'center', gap: '10px', background: '#f8f9fd', borderRadius: '12px', padding: '12px', marginBottom: '20px' },
  avatar: { width: '38px', height: '38px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: '700', fontSize: '14px', flexShrink: 0 },
  userName: { fontSize: '13px', fontWeight: '600', color: '#1a1a2e' },
  userRole: { fontSize: '11px', fontWeight: '500' },
  nav: { display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 },
  navItem: { display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '13px', color: '#555', fontWeight: '500', textAlign: 'left', transition: 'all 0.15s' },
  navItemActive: { fontWeight: '600' },
  navIcon: { fontSize: '16px', width: '20px', textAlign: 'center' },
  logoutBtn: { display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#e74c3c', fontSize: '13px', fontWeight: '500', borderRadius: '10px', marginTop: '8px' },
  main: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 },
  topbar: { background: '#fff', borderBottom: '1px solid #e8ecf4', padding: '16px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  topbarTitle: { fontSize: '16px', fontWeight: '600', color: '#1a1a2e', display: 'flex', alignItems: 'center', gap: '8px' },
  topbarRight: { display: 'flex', alignItems: 'center', gap: '12px' },
  roleBadge: { padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' },
  content: { padding: '24px 28px', flex: 1, overflowY: 'auto' },
};
