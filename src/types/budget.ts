import { Timestamp } from 'firebase/firestore';

export type BudgetStatus = 'draft' | 'sent' | 'approved' | 'rejected' | 'completed';

export interface BudgetItem {
  catalogId: string; // Ref ao catálogo (pode ser gerado on-the-fly também)
  name: string;
  type: 'part' | 'service';
  unitCost: number;
  unitPrice: number;
  quantity: number;
  unit?: string;
  totalPrice: number;
}

export interface Budget {
  id?: string;
  tenantId: string;
  budgetNumber: number; // Incremento gerado via Firestore Transaction no contador do Tenant
  clientId: string; 
  clientName: string; // Salvo em snapshot para consultas mais rápidas
  status: BudgetStatus;
  items: BudgetItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethodId?: string;
  paymentCondition?: string; // Ex: "PIX à vista"
  notes?: string;
  validUntil: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
