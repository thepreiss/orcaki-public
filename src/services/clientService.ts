import { collection, doc, addDoc, updateDoc, deleteDoc, getDoc, query, where, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase/config';
import type { Client } from '../types/client';

const COLLECTION_NAME = 'clients';

export const clientService = {
  // Escutar clientes em tempo real por Tenant
  subscribeToClients: (tenantId: string, callback: (clients: Client[]) => void) => {
    const q = query(collection(db, COLLECTION_NAME), where('tenantId', '==', tenantId));
    
    return onSnapshot(q, (snapshot) => {
      const clients: Client[] = [];
      snapshot.forEach((doc) => {
        clients.push({ id: doc.id, ...doc.data() } as Client);
      });
      callback(clients);
    }, (error) => {
      console.error("Error subscribing to clients:", error);
      callback([]); // Em caso de erro de permissão ou rede, retorna vazio
    });
  },

  // Obter um cliente por ID
  getClientById: async (clientId: string): Promise<Client | null> => {
    try {
      const docRef = doc(db, COLLECTION_NAME, clientId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Client;
      }
      return null;
    } catch (error) {
      console.error("Error getting client:", error);
      return null;
    }
  },

  // Criar novo cliente
  createClient: async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const docRef = await addDoc(collection(db, COLLECTION_NAME), {
        ...clientData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error("Error creating client:", error);
      throw error;
    }
  },

  // Atualizar cliente existente
  updateClient: async (clientId: string, clientData: Partial<Client>) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, clientId);
      
      // Filtramos os campos para não mandar id, createdAt, tenantId, etc.
      const { id, createdAt, tenantId, ...updatePayload } = clientData as any;
      
      await updateDoc(docRef, {
        ...updatePayload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating client:", error);
      throw error;
    }
  },

  // Remover cliente
  deleteClient: async (clientId: string) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, clientId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error("Error deleting client:", error);
      throw error;
    }
  },

  // Alternar status ativo
  toggleClientStatus: async (clientId: string, active: boolean) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, clientId);
      await updateDoc(docRef, {
        active,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error toggling client status:", error);
      throw error;
    }
  }
};
