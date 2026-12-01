import { create } from 'zustand';
import type { UserProfile, Tenant } from '../types/models';

interface AuthState {
  user: UserProfile | null;
  tenant: Tenant | null;
  isAuthLoading: boolean;
  setUser: (user: UserProfile | null) => void;
  setTenant: (tenant: Tenant | null) => void;
  setAuthLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  tenant: null,
  isAuthLoading: true,
  setUser: (user) => set({ user }),
  setTenant: (tenant) => set({ tenant }),
  setAuthLoading: (isAuthLoading) => set({ isAuthLoading })
}));
