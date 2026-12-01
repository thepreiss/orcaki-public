import React from 'react';
import { NavLink } from 'react-router';
import { ChartLineUp, FileText, Users, List, Plus } from '@phosphor-icons/react';
import { useUIStore } from '../../../stores/uiStore';
import styles from './BottomNav.module.css';

export const BottomNav: React.FC = () => {
  const toggleSidebar = useUIStore(state => state.toggleSidebar);

  return (
    <nav className={styles.bottomNav}>
      <NavLink to="/dashboard" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
        <ChartLineUp size={24} weight="duotone" />
        <span>Início</span>
      </NavLink>
      
      <NavLink to="/budgets" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
        <FileText size={24} weight="duotone" />
        <span>Orçamentos</span>
      </NavLink>
      
      {/* FAB Central para Criar Orçamento (Ação Mais Comum) */}
      <div className={styles.fabWrapper}>
        <button className={styles.fabBtn} aria-label="Novo Orçamento">
          <Plus size={28} weight="bold" />
        </button>
      </div>

      <NavLink to="/clients" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
        <Users size={24} weight="duotone" />
        <span>Clientes</span>
      </NavLink>

      <button className={styles.navItem} onClick={toggleSidebar}>
        <List size={24} weight="duotone" />
        <span>Menu</span>
      </button>
    </nav>
  );
};
