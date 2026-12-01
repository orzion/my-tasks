// הופך את הקוד ש-Firebase נותן (const firebaseConfig = {...}) למשתני סביבה לבנייה
const fs = require('fs');
const raw = process.env.FIREBASE_CONFIG || '';
const map = {
  apiKey: 'EXPO_PUBLIC_FIREBASE_API_KEY',
  authDomain: 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
  projectId: 'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
  storageBucket: 'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'EXPO_PUBLIC_FIREBASE_APP_ID',
};
const lines = [];
for (const [k, env] of Object.entries(map)) {
  const m = raw.match(new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`));
  if (m) lines.push(`${env}=${m[1]}`);
}
console.log(raw ? `Firebase: found ${lines.length}/6 values` : 'Firebase: no secret, building without sync');
if (process.env.GITHUB_ENV) fs.appendFileSync(process.env.GITHUB_ENV, lines.join('\n') + (lines.length ? '\n' : ''));
else fs.writeFileSync('.env', lines.join('\n') + '\n');
