// ===== הגדרות האפליקציה — ממלאים פעם אחת לפי המדריך (מדריך-התקנה.md) =====
// אל תעלה את הקובץ הזה ל-GitHub ציבורי: יש בו את המפתחות שלך.

// מפתח Gemini חינמי מ-https://aistudio.google.com/apikey
export const GEMINI_API_KEY = '';

// המודל לקריאת הצילום. אם יפסיק לעבוד, האפליקציה תנסה אוטומטית את המודל הגיבוי.
export const GEMINI_MODEL = 'gemini-3.5-flash';
export const GEMINI_FALLBACK_MODEL = 'gemini-2.5-flash';

// הגדרות Firebase (לסנכרון בין הטלפון למחשב). משאירים ריק = עובד בלי סנכרון.
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
