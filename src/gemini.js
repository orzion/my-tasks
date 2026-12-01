import { GEMINI_API_KEY, GEMINI_MODELS } from '../config';
import { dateKey } from './dates';

const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const hasGemini = !!GEMINI_API_KEY;

function buildPrompt() {
  const now = new Date();
  return [
    `Today is ${dateKey(now)} (${DAYS_EN[now.getDay()]}).`,
    'The image is a photo of a task sheet, usually handwritten in Hebrew.',
    'It is often a weekly planner: columns headed by Hebrew day letters א (Sunday, w=0), ב (Monday, w=1), ג (w=2), ד (w=3), ה (w=4), ו (Friday, w=5), ש (Saturday, w=6), usually ordered right-to-left.',
    'Every item inside a day column belongs to that weekday: set "w" to that day number.',
    'Items that are not in a day column (for example a numbered list of general tasks at the bottom, or a note at the side) get "w": null.',
    'Times look like "9:00", "11:00-12:00" or "17:30" (often highlighted). Use the START time as "tm" (HH:MM, 24h); if there is a range, put it in "n". No time written → "tm": "".',
    'If an exact calendar date is written (like 3.12), put it in "d" as YYYY-MM-DD (nearest upcoming), otherwise "d": "".',
    '"t" = the task title in Hebrew, exactly as written (only fix obvious spelling). "n" = any other details written with that item, otherwise "".',
    'VERY IMPORTANT — handwriting: include an item in "tasks" ONLY if you can read it confidently. Never guess or invent words.',
    'If you can see that something is written but cannot read it reliably, do NOT put it in "tasks": put it in "unclear" with',
    '"where" = where it is on the sheet, in short Hebrew (for example "עמודת יום ג׳, שורה שנייה" or "רשימה למטה, סעיף 3"), "w" = its weekday number or null, and "text" = only the words you could read (or "").',
    'Return ONLY JSON in this shape: {"tasks":[{"t":"","w":null,"d":"","tm":"","n":""}],"unclear":[{"where":"","w":null,"text":""}]}',
  ].join('\n');
}

// מספר יום בשבוע (0=ראשון) → התאריך הקרוב (כולל היום)
function nextWeekday(w) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + ((w - d.getDay() + 7) % 7));
  return dateKey(d);
}
const toDate = (x) =>
  /^\d{4}-\d\d-\d\d$/.test(x.d || '') ? x.d : Number.isInteger(x.w) && x.w >= 0 && x.w <= 6 ? nextWeekday(x.w) : '';

const TIMEOUT_MS = 90000;

async function callModel(model, base64, mimeType, lowThinking = true) {
  const generationConfig = { responseMimeType: 'application/json', temperature: 0 };
  // רמת חשיבה בינונית: איזון בין מהירות לדיוק בקריאת כתב יד
  if (lowThinking) generationConfig.thinkingConfig = { thinkingLevel: 'medium' };
  const ctrl = new AbortController();
  let timedOut = false;
  const started = Date.now();
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt() }, { inline_data: { mime_type: mimeType, data: base64 } }] }],
        generationConfig,
      }),
    });
  } catch (e) {
    const secs = Math.round((Date.now() - started) / 1000);
    const err = new Error(
      timedOut
        ? `${model} לא ענה תוך ${TIMEOUT_MS / 1000} שניות`
        : `שגיאת רשת מול ${model} אחרי ${secs} שניות (${e.name || ''}: ${e.message || e})`
    );
    err.network = true;
    throw err;
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok && res.status === 400 && lowThinking && /thinking/i.test(data?.error?.message || '')) {
    return callModel(model, base64, mimeType, false); // המודל לא תומך בהגדרת חשיבה — שולחים בלעדיה
  }
  if (!res.ok) {
    const err = new Error(data?.error?.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  const json = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim());
  const rawTasks = Array.isArray(json) ? json : json?.tasks || [];
  const rawUnclear = Array.isArray(json?.unclear) ? json.unclear : [];
  const tasks = rawTasks
    .filter((x) => x && String(x.t || '').trim())
    .map((x) => ({
      t: String(x.t).trim().slice(0, 200),
      d: toDate(x),
      tm: /^\d{1,2}:\d\d$/.test(x.tm || '') ? x.tm.padStart(5, '0') : '',
      n: String(x.n || '').trim().slice(0, 1000),
    }));
  const unclear = rawUnclear
    .filter((x) => x && (x.where || x.text))
    .map((x) => ({ where: String(x.where || '').slice(0, 120), text: String(x.text || '').slice(0, 200), d: toDate(x) }));
  return { tasks, unclear };
}

// מקבל תמונה (base64) ומחזיר { tasks: משימות שנקראו, unclear: דברים שלא הצלחנו לקרוא }
export async function extractTasksFromImage(base64, mimeType = 'image/jpeg') {
  if (!hasGemini) throw new Error('חסר מפתח Gemini בקובץ config.js');
  let first = null;
  for (const model of GEMINI_MODELS) {
    try {
      return await callModel(model, base64, mimeType);
    } catch (e) {
      if (e.status === 401 || e.status === 403) throw new Error('מפתח Gemini לא תקין — בדוק את GEMINI_API_KEY');
      if (!e.status && !e.network) throw e; // התשובה לא הייתה JSON תקין
      first = first || e; // המודל לא זמין / נגמרה המכסה / לא ענה → מנסים את הבא
    }
  }
  throw first;
}
