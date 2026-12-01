import { collection, doc, addDoc, updateDoc, deleteDoc, query, where, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase/config';
import type { Transaction } from '../types/finance';

const COLLECTION_NAME = 'transactions';

export const financeService = {
  subscribeToTransactions: (tenantId: string, callback: (transactions: Transaction[]) => void) => {
    const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId));
    
    return onSnapshot(q, (snapshot) => {
      const transactions: Transaction[] = [];
      snapshot.forEach((doc) => {
        transactions.push({ id: doc.id, ...doc.data() } as Transaction);
      });
      callback(transactions);
    }, (error) => {
      console.error("Error subscribing to transactions:", error);
      callback([]);
    });
  },

  createTransaction: async (transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const docRef = await addDoc(collection(db, COLLECTION_NAME), {
        ...transactionData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error("Error creating transaction:", error);
      throw error;
    }
  },

  updateTransaction: async (transactionId: string, transactionData: Partial<Transaction>) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, transactionId);
      const { id, createdAt, tenantId, ...updatePayload } = transactionData as any;
      
      await updateDoc(docRef, {
        ...updatePayload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating transaction:", error);
      throw error;
    }
  },

  deleteTransaction: async (transactionId: string) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, transactionId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error("Error deleting transaction:", error);
      throw error;
    }
  }
};
