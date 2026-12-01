import React from 'react';
import { NavLink } from 'react-router';
import { ChartLineUp, FileText, Users, Package, ShoppingCart, Gear, SignOut, List, Money } from '@phosphor-icons/react';
import { useAuthStore } from '../../../stores/authStore';
import { authService } from '../../../features/auth/authService';
import { useUIStore } from '../../../stores/uiStore';
import styles from './Sidebar.module.css';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: ChartLineUp },
  { path: '/budgets', label: 'Orçamentos', icon: FileText },
  { path: '/clients', label: 'Clientes', icon: Users },
  { path: '/catalog', label: 'Catálogo', icon: Package },
  { path: '/inventory', label: 'Estoque', icon: ShoppingCart },
  { path: '/finance', label: 'Financeiro', icon: Money },
  { path: '/settings/members', label: 'Configurações', icon: Gear }
];

export const Sidebar: React.FC = () => {
  const { tenant } = useAuthStore();
  const { sidebarOpen, setSidebarOpen } = useUIStore();

  const handleClose = () => setSidebarOpen(false);

  return (
    <>
      {/* Overlay para Mobile/Tablet */}
      {sidebarOpen && <div className={styles.overlay} onClick={handleClose} />}
      
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
        <div className={styles.header}>
          <div className={styles.brand}>
            <span className={styles.logoIcon}>⬡</span>
            <span className={styles.brandName}>Orçaki</span>
          </div>
          <button className={styles.closeBtn} onClick={handleClose} aria-label="Fechar menu">
            <List size={24} />
          </button>
        </div>

        <div className={styles.tenantInfo}>
          <div className={styles.tenantAvatar}>
            {tenant?.tradeName.substring(0, 2).toUpperCase()}
          </div>
          <div className={styles.tenantDetails}>
            <span className={styles.tenantName}>{tenant?.tradeName}</span>
            <span className={styles.tenantLabel}>Área Admin</span>
          </div>
        </div>

        <nav className={styles.nav}>
          {NAV_ITEMS.map((item) => (
            <NavLink 
              key={item.path} 
              to={item.path} 
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
              onClick={handleClose}
            >
              <item.icon size={22} weight="duotone" className={styles.navIcon} />
              <span className={styles.navLabel}>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.footer}>
          <button className={styles.logoutBtn} onClick={() => authService.signOut()}>
            <SignOut size={22} className={styles.navIcon} />
            <span className={styles.navLabel}>Sair do sistema</span>
          </button>
        </div>
      </aside>
    </>
  );
};
