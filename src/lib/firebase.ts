import { initializeApp } from 'firebase/app';
import { browserSessionPersistence, getAuth, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyC2vrrTROaq8IWu8jUhPBxSUbPVYeCRP0M',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'nika-rei.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'nika-rei',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:406543994270:web:4951ad5da7c95ca961da8f',
});

export const auth = getAuth(app);
// The unlocked state lives only for this browser session (closing the tab locks it again).
export const authReady = setPersistence(auth, browserSessionPersistence).catch(() => {});
export const db = getFirestore(app);
