import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { browserSessionPersistence, getAuth, setPersistence } from 'firebase/auth';
import { APP_ID } from '../constants.js';

export async function initFirebaseServices() {
  const response = await fetch('/__/firebase/init.json');
  if (!response.ok) throw new Error('Firebase Hosting configuration unavailable');
  const config = await response.json();
  if (config.projectId !== 'learning-check-in-system' || !config.apiKey || !config.appId) {
    throw new Error('Unexpected Firebase project or incomplete configuration');
  }

  const app = getApps().length ? getApp() : initializeApp(config);
  const db = getFirestore(app);

  let auth = null;
  try {
    auth = getAuth(app);
    await setPersistence(auth, browserSessionPersistence);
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
