import { collection, doc, updateDoc, deleteDoc, query, where, onSnapshot, serverTimestamp, runTransaction } from 'firebase/firestore';
import { db } from '../lib/firebase/config';
import type { Budget } from '../types/budget';

const COLLECTION_NAME = 'budgets';

export const budgetService = {
  subscribeToBudgets: (tenantId: string, callback: (budgets: Budget[]) => void) => {
    const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId));
    
    return onSnapshot(q, (snapshot) => {
      const budgets: Budget[] = [];
      snapshot.forEach((doc) => {
        budgets.push({ id: doc.id, ...doc.data() } as Budget);
      });
      callback(budgets);
    }, (error) => {
      console.error("Error subscribing to budgets:", error);
      callback([]);
    });
  },

  getBudgetById: async (budgetId: string): Promise<Budget | null> => {
    try {
      const { getDoc } = await import('firebase/firestore');
      const docRef = doc(db, COLLECTION_NAME, budgetId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Budget;
      }
      return null;
    } catch (error) {
      console.error("Error getting budget:", error);
      return null;
    }
  },

  createBudget: async (tenantId: string, budgetData: Omit<Budget, 'id' | 'budgetNumber' | 'createdAt' | 'updatedAt'>) => {
    try {
      const tenantRef = doc(db, 'tenants', tenantId);
      const budgetsColRef = collection(db, COLLECTION_NAME);

      return await runTransaction(db, async (transaction) => {
        const tenantDoc = await transaction.get(tenantRef);
        if (!tenantDoc.exists()) {
          throw new Error("Tenant does not exist!");
        }

        const currentCounter = tenantDoc.data().budgetCounter || 0;
        const newCounter = currentCounter + 1;

        // Increment the tenant counter
        transaction.update(tenantRef, { budgetCounter: newCounter });

        // Add the new budget with the sequential number
        const newBudgetRef = doc(budgetsColRef);
        const newBudget: Budget = {
          ...budgetData,
          budgetNumber: newCounter,
          tenantId: tenantId,
          createdAt: serverTimestamp() as any,
          updatedAt: serverTimestamp() as any,
        };
        transaction.set(newBudgetRef, newBudget);

        return newBudgetRef.id;
      });
    } catch (error) {
      console.error("Error creating budget:", error);
      throw error;
    }
  },

  updateBudget: async (budgetId: string, budgetData: Partial<Budget>) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, budgetId);
      const { id, createdAt, tenantId, budgetNumber, ...updatePayload } = budgetData as any;
      
      await updateDoc(docRef, {
        ...updatePayload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating budget:", error);
      throw error;
    }
  },

  updateBudgetStatus: async (budgetId: string, status: Budget['status']) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, budgetId);
      await updateDoc(docRef, {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating budget status:", error);
      throw error;
    }
  },

  deleteBudget: async (budgetId: string) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, budgetId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error("Error deleting budget:", error);
      throw error;
    }
  }
};
