import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase/config';
import { useAuthStore } from '../../stores/authStore';
import type { Tenant, UserProfile } from '../../types/models';

export function useAuthListener() {
  const { setUser, setTenant, setAuthLoading } = useAuthStore();

  useEffect(() => {
    let unsubscribeUserSnapshot: (() => void) | null = null;
    let unsubscribeTenantSnapshot: (() => void) | null = null;

    // Escuta mudanças no token de sessão do Google
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      // Limpa listeners antigos ao mudar o estado de autenticação
      if (unsubscribeUserSnapshot) {
        unsubscribeUserSnapshot();
        unsubscribeUserSnapshot = null;
      }
      if (unsubscribeTenantSnapshot) {
        unsubscribeTenantSnapshot();
        unsubscribeTenantSnapshot = null;
      }

      if (!firebaseUser) {
        setUser(null);
        setTenant(null);
        setAuthLoading(false);
        return;
      }

      // Escuta o perfil do usuário em tempo real no Firestore
      const userRef = doc(db, 'users', firebaseUser.uid);
      
      unsubscribeUserSnapshot = onSnapshot(
        userRef,
        (userSnap) => {
          if (userSnap.exists()) {
            const profile = userSnap.data() as UserProfile;
            setUser(profile);

            // Se pertencer a uma empresa, escuta alterações nessa empresa em tempo real
            if (profile.tenantId) {
              // Garante a limpeza do listener do tenant anterior se houver troca
              if (unsubscribeTenantSnapshot) {
                unsubscribeTenantSnapshot();
              }

              const tenantRef = doc(db, 'tenants', profile.tenantId);
              unsubscribeTenantSnapshot = onSnapshot(
                tenantRef,
                (tenantSnap) => {
                  if (tenantSnap.exists()) {
                    setTenant(tenantSnap.data() as Tenant);
                  } else {
                    setTenant(null);
                  }
                  setAuthLoading(false);
                },
                (error) => {
                  console.error('Erro ao escutar empresa (tenant):', error);
                  setTenant(null);
                  setAuthLoading(false);
                }
              );
            } else {
              setTenant(null);
              setAuthLoading(false);
            }
          } else {
            // Primeiro login: o documento do usuário ainda está sendo criado pelo signInWithGoogle
            setUser(null);
            setTenant(null);
            setAuthLoading(false);
          }
        },
        (error) => {
          console.error('Erro ao escutar perfil do usuário:', error);
          setUser(null);
          setTenant(null);
          setAuthLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUserSnapshot) unsubscribeUserSnapshot();
      if (unsubscribeTenantSnapshot) unsubscribeTenantSnapshot();
    };
  }, [setUser, setTenant, setAuthLoading]);
}
