import { Timestamp } from 'firebase/firestore';

export type TransactionType = 'income' | 'expense';
export type TransactionStatus = 'pending' | 'paid' | 'cancelled';

export interface Transaction {
  id?: string;
  tenantId: string;
  type: TransactionType;
  description: string;
  category: string;
  amount: number;
  dueDate: Timestamp;
  paidDate?: Timestamp;
  status: TransactionStatus;
  paymentMethod?: string;
  budgetId?: string; // Se a receita veio de um orçamento específico
  clientId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type FinancialTransaction = Transaction;
