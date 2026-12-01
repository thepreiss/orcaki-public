import { collection, doc, addDoc, updateDoc, deleteDoc, query, where, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase/config';
import type { CatalogItem } from '../types/catalog';

const COLLECTION_NAME = 'catalog';

export const catalogService = {
  subscribeToCatalogItems: (tenantId: string, callback: (items: CatalogItem[]) => void) => {
    const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId));
    
    return onSnapshot(q, (snapshot) => {
      const items: CatalogItem[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as CatalogItem);
      });
      callback(items);
    }, (error) => {
      console.error("Error subscribing to catalog:", error);
      callback([]);
    });
  },

  createCatalogItem: async (itemData: Omit<CatalogItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const docRef = await addDoc(collection(db, COLLECTION_NAME), {
        ...itemData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error("Error creating catalog item:", error);
      throw error;
    }
  },

  updateCatalogItem: async (itemId: string, itemData: Partial<CatalogItem>) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, itemId);
      const { id, createdAt, tenantId, ...updatePayload } = itemData as any;
      
      await updateDoc(docRef, {
        ...updatePayload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating catalog item:", error);
      throw error;
    }
  },

  deleteCatalogItem: async (itemId: string) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, itemId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error("Error deleting catalog item:", error);
      throw error;
    }
  },

  updateStockQuantity: async (itemId: string, newQuantity: number) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, itemId);
      await updateDoc(docRef, {
        stockQuantity: newQuantity,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating stock:", error);
      throw error;
    }
  },

  toggleCatalogItemStatus: async (itemId: string, active: boolean) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, itemId);
      await updateDoc(docRef, {
        active,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error toggling item status:", error);
      throw error;
    }
  }
};
