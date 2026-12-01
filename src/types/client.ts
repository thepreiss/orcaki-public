import { Timestamp } from 'firebase/firestore';
import type { Address } from './models'; // Importando interface genérica

export type ClientType = 'fisica' | 'juridica';

export interface Client {
  id?: string;
  tenantId: string;
  type: ClientType;
  name: string; // Nome ou Razão Social
  tradeName?: string; // Nome Fantasia (apenas PJ)
  document?: string; // CPF ou CNPJ formatado
  email: string;
  phone: string;
  mobile?: string;
  address: Address;
  active: boolean;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
