import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

/**
 * Paste your Firebase project configuration keys below.
 * Find these in: Firebase Console -> Project Settings -> Your Apps -> Web App.
 */
const firebaseConfig = {
 apiKey: "AIzaSyCHx9-gnpQL3RqOkq9mid8cf_bK8NSf4CU",
  authDomain: "college-no-dues.firebaseapp.com",
  projectId: "college-no-dues",
  storageBucket: "college-no-dues.firebasestorage.app",
  messagingSenderId: "1012564195373",
  appId: "1:1012564195373:web:2472bbcbc8309083fe60a4",
  measurementId: "G-VBZRE6WDY6"
};

/**
 * Checks whether the placeholder values above have been replaced with real
 * Firebase project keys. When false, the app automatically runs in Local Demo
 * Mode (using browser localStorage) so you can test every feature immediately.
 */
export const isFirebaseConfigured =
  firebaseConfig.apiKey !== 'YOUR_API_KEY' &&
  firebaseConfig.projectId !== 'YOUR_PROJECT_ID' &&
  Boolean(firebaseConfig.apiKey) &&
  Boolean(firebaseConfig.projectId);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
