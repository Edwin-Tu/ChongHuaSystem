import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { browserSessionPersistence, connectAuthEmulator, getAuth, setPersistence } from 'firebase/auth';
import { APP_ID } from '../constants.js';

const USE_EMULATOR = import.meta.env.VITE_USE_FIREBASE_EMULATOR === '1';

const EMULATOR_CONFIG = {
  projectId: 'demo-chonghua-local',
  apiKey: 'demo-local-key',
  authDomain: 'demo-chonghua-local.firebaseapp.com',
  appId: '1:123456789:web:local-test',
};

export async function initFirebaseServices() {
  let config;
  if (USE_EMULATOR) {
    // Local preview never fetches the production Hosting configuration.
    config = EMULATOR_CONFIG;
  } else {
    const response = await fetch('/__/firebase/init.json');
    if (!response.ok) throw new Error('Firebase Hosting configuration unavailable');
    config = await response.json();
    if (config.projectId !== 'learning-check-in-system' || !config.apiKey || !config.appId) {
      throw new Error('Unexpected Firebase project or incomplete configuration');
    }
  }

  const app = getApps().length ? getApp() : initializeApp(config);
  const db = getFirestore(app);
  if (USE_EMULATOR) connectFirestoreEmulator(db, '127.0.0.1', 9080);

  let auth = null;
  try {
    auth = getAuth(app);
    await setPersistence(auth, browserSessionPersistence);
    if (USE_EMULATOR) connectAuthEmulator(auth, 'http://127.0.0.1:9199', { disableWarnings: true });
  } catch (authError) {
    auth = null;
    console.error('Auth init error:', authError.code);
  }

  return { app, db, auth };
}

// Paths follow artifacts/{appId}/public/data/...
export const CHECKINS_COLLECTION = ['artifacts', APP_ID, 'public', 'data', 'checkins'];
export const BONUS_COLLECTION = ['artifacts', APP_ID, 'public', 'data', 'bonusTasks'];
export const MEMBERS_DOC = ['artifacts', APP_ID, 'public', 'data', 'settings', 'members'];
