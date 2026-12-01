import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  tenantId: string | null;
  role: 'admin' | 'manager' | 'technician';
  photoURL?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lgpdConsentVersion: string;
  lgpdConsentDate: Timestamp;
}

export interface Address {
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface Tenant {
  tenantId: string;
  tradeName: string;
  companyName: string;
  cnpj: string;
  stateRegistration?: string;
  municipalRegistration?: string;
  phone: string;
  email: string;
  address: Address;
  logoBase64?: string;
  businessCategory?: string;
  inviteCode?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  budgetCounter: number;
}
