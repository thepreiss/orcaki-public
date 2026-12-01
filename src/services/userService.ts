import { collection, query, where, getDocs, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase/config';
import type { UserProfile } from '../types/models';

export const userService = {
  getUsersByTenant: async (tenantId: string): Promise<UserProfile[]> => {
    try {
      const q = query(collection(db, 'users'), where('tenantId', '==', tenantId));
      const querySnapshot = await getDocs(q);
      
      const users: UserProfile[] = [];
      querySnapshot.forEach((doc) => {
        users.push(doc.data() as UserProfile);
      });
      
      return users;
    } catch (error) {
      console.error("Error fetching users by tenant:", error);
      throw error;
    }
  },

  updateUserRole: async (userId: string, role: 'admin' | 'manager' | 'technician') => {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        role,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error updating user role:", error);
      throw error;
    }
  },

  removeUserFromTenant: async (userId: string) => {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        tenantId: null,
        role: 'technician', // Reseta a role para um padrão seguro
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error removing user from tenant:", error);
      throw error;
    }
  }
};
