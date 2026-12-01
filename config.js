// ===== הגדרות האפליקציה =====
// המפתחות לא נשמרים בקוד: הם מגיעים מ-GitHub Secrets בזמן בניית ה-APK
// (או מקובץ .env כשמריצים במחשב — ראה מדריך).

// מפתח Gemini חינמי מ-https://aistudio.google.com/apikey
export const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';

// המודל לקריאת הצילום. אם יפסיק לעבוד, האפליקציה תנסה אוטומטית את מודל הגיבוי.
export const GEMINI_MODEL = 'gemini-3.5-flash';
export const GEMINI_FALLBACK_MODEL = 'gemini-2.5-flash';

// הגדרות Firebase (סנכרון בין הטלפון למחשב). ריק = עובד בלי סנכרון.
export const FIREBASE_CONFIG = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};
