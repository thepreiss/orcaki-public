import { doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase/config';
import type { Tenant } from '../types/models';

export const tenantService = {
  updateTenant: async (tenantId: string, tenantData: Partial<Tenant>) => {
    try {
      const docRef = doc(db, 'tenants', tenantId);
      const { tenantId: id, createdAt, ...updatePayload } = tenantData as any;
      
      await updateDoc(docRef, {
        ...updatePayload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating tenant:", error);
      throw error;
    }
  },

  getTenantByInviteCode: async (code: string): Promise<Tenant | null> => {
    try {
      // 1. Busca na coleção `invites` usando o código como ID do documento
      const inviteRef = doc(db, 'invites', code);
      const inviteSnap = await getDoc(inviteRef);
      
      if (!inviteSnap.exists()) {
        return null; // Código inválido ou expirado
      }
      
      const tenantId = inviteSnap.data().tenantId;
      
      // 2. Busca os dados da empresa (Tenant)
      const tenantRef = doc(db, 'tenants', tenantId);
      const tenantSnap = await getDoc(tenantRef);
      
      if (!tenantSnap.exists()) {
        return null;
      }

      return tenantSnap.data() as Tenant;
    } catch (error) {
      console.error("Error getting tenant by invite code:", error);
      throw error;
    }
  }
};
