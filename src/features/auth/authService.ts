import { GoogleAuthProvider, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase/config';
import type { UserProfile } from '../../types/models';

const provider = new GoogleAuthProvider();

export const authService = {
  signInWithGoogle: async (): Promise<UserProfile> => {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    
    // Verifica se o usuário já existe no Firestore
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return userSnap.data() as UserProfile;
    } else {
      // Primeiro login: cria perfil no Firestore
      const newUser: UserProfile = {
        uid: user.uid,
        displayName: user.displayName || 'Usuário Orçaki',
        email: user.email || '',
        tenantId: null, // Sem empresa vinculada ainda (forçará o Onboarding)
        role: 'admin', 
        photoURL: user.photoURL || undefined,
        createdAt: serverTimestamp() as Timestamp,
        updatedAt: serverTimestamp() as Timestamp,
        lgpdConsentVersion: '1.0',
        lgpdConsentDate: serverTimestamp() as Timestamp
      };
      
      await setDoc(userRef, newUser);
      return newUser;
    }
  },
  
  signOut: async (): Promise<void> => {
    await firebaseSignOut(auth);
  },
  
  getUserProfile: async (uid: string): Promise<UserProfile | null> => {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    return userSnap.exists() ? (userSnap.data() as UserProfile) : null;
  }
};
