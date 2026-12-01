import { createBrowserRouter, Navigate } from 'react-router';
import { useAuthStore } from '../stores/authStore';
import { LoginPage } from '../features/auth/LoginPage';
import { OnboardingPage } from '../features/auth/OnboardingPage';
import { AppLayout } from '../components/layout/AppLayout';
import { SettingsPage } from '../features/settings/SettingsPage';
import { CatalogPage } from '../features/catalog/CatalogPage';
import { InventoryPage } from '../features/catalog/InventoryPage';
import { ClientsPage } from '../features/clients/ClientsPage';
import { BudgetsPage } from '../features/budgets/BudgetsPage';
import { BudgetFormPage } from '../features/budgets/BudgetFormPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { FinancePage } from '../features/finance/FinancePage';

const ProtectedRoute = () => {
  const { user, tenant, isAuthLoading } = useAuthStore();
  
  if (isAuthLoading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--clr-text-secondary)' }}>Validando sessão...</p>
      </div>
    );
  }
  
  if (!user) return <Navigate to="/login" replace />;
  if (!tenant) return <Navigate to="/onboarding" replace />;
  
  return <AppLayout />;
};

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />
  },
  {
    path: '/onboarding',
    element: <OnboardingPage />
  },
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <Navigate to="/dashboard" replace /> 
      },
      {
        path: '/dashboard',
        element: <DashboardPage />
      },
      {
        path: '/budgets',
        element: <BudgetsPage />
      },
      {
        path: '/budgets/new',
        element: <BudgetFormPage />
      },
      {
        path: '/budgets/:id/edit',
        element: <BudgetFormPage />
      },
      {
        path: '/finance',
        element: <FinancePage />
      },
      {
        path: '/clients',
        element: <ClientsPage />
      },
      {
        path: '/catalog',
        element: <CatalogPage />
      },
      {
        path: '/inventory',
        element: <InventoryPage />
      },
      {
        path: '/settings',
        element: <SettingsPage />
      },
      {
        path: '/settings/:tab',
        element: <SettingsPage />
      }
    ]
  }
]);
