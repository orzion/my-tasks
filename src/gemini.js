import { GEMINI_API_KEY, GEMINI_MODELS } from '../config';
import { dateKey } from './dates';

const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const hasGemini = !!GEMINI_API_KEY;

function buildPrompt() {
  const now = new Date();
  return (
    `Today is ${dateKey(now)} (${DAYS_EN[now.getDay()]}). ` +
    'The image is a photo of a task sheet, usually in Hebrew. Extract every task on it. ' +
    'Return ONLY a JSON array of objects: ' +
    '{"t": short task title in the sheet\'s language, "d": "YYYY-MM-DD" or "", "tm": "HH:MM" (24h) or "", "n": extra details or ""}. ' +
    'If only a weekday is written, use its next occurrence from today (today counts). ' +
    'If a date has no year, use the nearest upcoming one. Never invent dates or times that are not on the sheet. ' +
    'If there are no tasks, return [].'
  );
}

async function callModel(model, base64, mimeType) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt() }, { inline_data: { mime_type: mimeType, data: base64 } }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      }),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  const json = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim());
  const list = Array.isArray(json) ? json : json?.tasks || [];
  return list
    .filter((x) => x && x.t)
    .map((x) => ({
      t: String(x.t).slice(0, 200),
      d: /^\d{4}-\d\d-\d\d$/.test(x.d || '') ? x.d : '',
      tm: /^\d\d:\d\d$/.test(x.tm || '') ? x.tm : '',
      n: String(x.n || '').slice(0, 1000),
    }));
}

// מקבל תמונה (base64) ומחזיר רשימת משימות
export async function extractTasksFromImage(base64, mimeType = 'image/jpeg') {
  if (!hasGemini) throw new Error('חסר מפתח Gemini בקובץ config.js');
  let first = null;
  for (const model of GEMINI_MODELS) {
    try {
      return await callModel(model, base64, mimeType);
    } catch (e) {
      if (e.status === 401 || e.status === 403) throw new Error('מפתח Gemini לא תקין — בדוק את GEMINI_API_KEY');
      if (!e.status) throw e; // שגיאת רשת / תשובה לא תקינה — לא קשור למודל
      first = first || e;    // המודל לא זמין / נגמרה המכסה שלו → מנסים את הבא
    }
  }
  throw first;
}
