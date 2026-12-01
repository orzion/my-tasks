import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { FIREBASE_CONFIG } from '../config';
import { makeAuth } from './auth';

export const hasFirebase = !!FIREBASE_CONFIG.apiKey && !!FIREBASE_CONFIG.projectId;

let app = null;
export let auth = null;
export let db = null;

if (hasFirebase) {
  app = initializeApp(FIREBASE_CONFIG);
  auth = makeAuth(app);
  db = getFirestore(app);
}
