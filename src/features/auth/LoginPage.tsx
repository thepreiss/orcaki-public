import React, { useState } from 'react';
import { Navigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { authService } from './authService';
import { useAuthStore } from '../../stores/authStore';
import { useToastStore } from '../../stores/toastStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export const LoginPage: React.FC = () => {
  const { t } = useTranslation('common');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const user = useAuthStore(state => state.user);
  const addToast = useToastStore(state => state.addToast);

  // Redirecionamentos se já estiver logado
  if (user) {
    if (!user.tenantId) {
      return <Navigate to="/onboarding" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      await authService.signInWithGoogle();
      // O Zustand será preenchido automaticamente pelo useAuthListener() no App.tsx
    } catch (error: any) {
      console.error('Erro no login:', error);
      
      let msg = 'Ocorreu um erro ao tentar fazer login. Tente novamente.';
      
      // Mapeamento de erros conhecidos do Firebase Auth e Firestore
      if (error?.code) {
        switch (error.code) {
          case 'auth/unauthorized-domain':
            msg = 'Este domínio não está autorizado para login. Adicione "seu-dominio.web.app" na lista de Domínios Autorizados no Console do Firebase.';
            break;
          case 'auth/popup-closed-by-user':
            msg = 'O login foi cancelado porque a janela de autenticação foi fechada.';
            break;
          case 'auth/network-request-failed':
            msg = 'Falha na conexão de rede. Verifique seu acesso à internet.';
            break;
          case 'permission-denied':
            msg = 'Permissão negada ao acessar o banco de dados (Firestore). Verifique se as regras de segurança permitem o acesso.';
            break;
          case 'unavailable':
            msg = 'Banco de dados (Firestore) indisponível. Certifique-se de ter criado o banco Cloud Firestore no Console do Firebase.';
            break;
          default:
            msg = `Falha no login (${error.code}): ${error.message || 'Erro desconhecido'}`;
        }
      } else if (error?.message) {
        msg = `Erro: ${error.message}`;
      }
      
      addToast(msg, 'error', 8000);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-4)' }}>
      <Card style={{ maxWidth: 400, width: '100%', textAlign: 'center', padding: 'var(--space-8) var(--space-6)' }}>
        <h1 style={{ fontSize: 'var(--text-3xl)', color: 'var(--clr-primary-400)', fontWeight: 800, marginBottom: 'var(--space-2)' }}>
          ⬡ Orçaki
        </h1>
        <p style={{ color: 'var(--clr-text-secondary)', marginBottom: 'var(--space-8)' }}>
          Gestão de Orçamentos Profissional
        </p>
        
        <p style={{ marginBottom: 'var(--space-6)' }}>
          Bem-vindo ao Orçaki. Faça login seguro com o Google para continuar.
        </p>
        
        <Button 
          variant="primary" 
          size="lg" 
          onClick={handleGoogleLogin} 
          isLoading={isLoggingIn}
          style={{ width: '100%' }}
        >
          {t('loginWithGoogle')}
        </Button>
      </Card>
    </div>
  );
};
