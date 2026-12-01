import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router';
import { List, Bell, MagnifyingGlass, User, Gear, SignOut } from '@phosphor-icons/react';
import { useAuthStore } from '../../../stores/authStore';
import { useUIStore } from '../../../stores/uiStore';
import { authService } from '../../../features/auth/authService';
import styles from './Header.module.css';

export const Header: React.FC = () => {
  const { user } = useAuthStore();
  const toggleSidebar = useUIStore(state => state.toggleSidebar);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const [searchVal, setSearchVal] = useState(queryParam);
  
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifications: any[] = []; // Será preenchido via Firestore depois
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchVal(queryParam);
  }, [queryParam]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authService.signOut();
    } catch (error) {
      console.error("Erro ao deslogar", error);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSearch = searchVal.trim();
    const currentPath = location.pathname;
    let targetPath = '/budgets';
    
    if (currentPath.includes('/clients')) {
      targetPath = '/clients';
    } else if (currentPath.includes('/catalog')) {
      targetPath = '/catalog';
    } else if (currentPath.includes('/inventory')) {
      targetPath = '/inventory';
    }
    
    if (cleanSearch) {
      navigate(`${targetPath}?q=${encodeURIComponent(cleanSearch)}`);
    } else {
      navigate(targetPath);
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button className={styles.menuBtn} onClick={toggleSidebar} aria-label="Abrir menu">
          <List size={24} weight="bold" />
        </button>
        <form onSubmit={handleSearchSubmit} className={styles.searchBar}>
          <button type="submit" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <MagnifyingGlass size={20} className={styles.searchIcon} />
          </button>
          <input 
            type="text" 
            placeholder="Buscar orçamentos, clientes..." 
            className={styles.searchInput} 
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
        </form>
      </div>
      
      <div className={styles.right}>
        <div className={styles.profileContainer} ref={notifRef}>
          <button 
            className={styles.notificationBtn} 
            aria-label="Notificações"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={24} weight="duotone" />
            {notifications.length > 0 && (
              <span className={styles.badge}>{notifications.length}</span>
            )}
          </button>
          
          {showNotifications && (
            <div className={styles.dropdown} style={{ right: 0, left: 'auto', minWidth: '250px' }}>
              <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--clr-border-subtle)' }}>
                <strong style={{ fontSize: 'var(--text-sm)' }}>Notificações</strong>
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--clr-text-muted)', fontSize: 'var(--text-sm)' }}>
                  Nenhuma notificação nova.
                </div>
              ) : (
                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {/* Map over notifications here later */}
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className={styles.profileContainer} ref={profileRef}>
          <div className={styles.profile} onClick={() => setShowProfileMenu(!showProfileMenu)}>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user?.displayName?.split(' ')[0] || 'Usuário'}</span>
              <span className={styles.userRole}>{user?.role === 'admin' ? 'Admin' : 'Membro'}</span>
            </div>
            <div className={styles.avatar}>
              {user?.displayName?.substring(0, 2).toUpperCase() || 'U'}
            </div>
          </div>
          
          {showProfileMenu && (
            <div className={styles.dropdown}>
              <button className={styles.dropdownItem} onClick={() => { setShowProfileMenu(false); navigate('/settings#profile'); }}>
                <User size={18} />
                <span>Minha Conta</span>
              </button>
              <button className={styles.dropdownItem} onClick={() => { setShowProfileMenu(false); navigate('/settings'); }}>
                <Gear size={18} />
                <span>Configurações</span>
              </button>
              <div className={styles.dropdownDivider}></div>
              <button className={`${styles.dropdownItem} ${styles.danger}`} onClick={handleLogout}>
                <SignOut size={18} />
                <span>Sair</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
