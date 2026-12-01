import React from 'react';
import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar/Sidebar';
import { Header } from './Header/Header';
import { BottomNav } from './BottomNav/BottomNav';
import styles from './AppLayout.module.css';

export const AppLayout: React.FC = () => {
  return (
    <div className={styles.layout}>
      <Sidebar />
      <div className={styles.mainWrapper}>
        <Header />
        <main className={`${styles.mainContent} page-enter`}>
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
};
