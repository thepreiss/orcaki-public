import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';
// import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// Inicializa o app
const app = initializeApp(firebaseConfig);

// Inicializa os serviços principais
export const auth = getAuth(app);
export const db = getFirestore(app);

// Inicializa Analytics apenas em client side e modo produção (opcional)
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

// App Check (comentado temporariamente até configurarmos a chave do reCAPTCHA no painel)
/*
if (typeof window !== 'undefined' && import.meta.env.PROD) {
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider('SITE_KEY_RECAPTCHA'),
    isTokenAutoRefreshEnabled: true
  });
}
*/
