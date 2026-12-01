import { GEMINI_API_KEY, GEMINI_MODELS } from '../config';
import { dateKey } from './dates';

const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const hasGemini = !!GEMINI_API_KEY;

function buildPrompt(imageCount, hints) {
  const now = new Date();
  return [
    `Today is ${dateKey(now)} (${DAYS_EN[now.getDay()]}).`,
    'The images show a photo of a task sheet, usually handwritten in Hebrew.',
    imageCount > 1
      ? 'Image 1 is the whole sheet. Image 2 is a zoomed crop of the RIGHT half of the same photo and image 3 of the LEFT half. Use the zoomed crops to read small handwriting, and image 1 for the layout. Each task appears once — do not duplicate tasks seen in more than one image.'
      : '',
    hints.length
      ? `Words and tasks this person often writes (use them to decode unclear handwriting, but only when the shapes really match): ${hints.join(' | ')}`
      : '',
    'It is often a weekly planner: columns headed by Hebrew day letters א (Sunday, w=0), ב (Monday, w=1), ג (w=2), ד (w=3), ה (w=4), ו (Friday, w=5), ש (Saturday, w=6), usually ordered right-to-left.',
    'Every item inside a day column belongs to that weekday: set "w" to that day number.',
    'Items that are not in a day column (for example a numbered list of general tasks at the bottom, or a note at the side) get "w": null.',
    'Times look like "9:00", "11:00-12:00" or "17:30" (often highlighted). Use the START time as "tm" (HH:MM, 24h); if there is a range, put it in "n". No time written → "tm": "".',
    'If an exact calendar date is written (like 3.12), put it in "d" as YYYY-MM-DD (nearest upcoming), otherwise "d": "".',
    '"t" = the task title in Hebrew, exactly as written (only fix obvious spelling). "n" = any other details written with that item, otherwise "".',
    '"c" = the task type, one of: "study" (school, course, homework, project), "work" (job, shifts, meetings for work), "personal" (friends, family, errands, shopping, appointments), "home" (chores, cleaning, cooking), "sport" (gym, running, training). Use "" if unsure.',
    'VERY IMPORTANT — handwriting: include an item in "tasks" ONLY if you can read it confidently. Never guess or invent words.',
    'If you can see that something is written but cannot read it reliably, do NOT put it in "tasks": put it in "unclear" with',
    '"where" = where it is on the sheet, in short Hebrew (for example "עמודת יום ג׳, שורה שנייה" or "רשימה למטה, סעיף 3"), "w" = its weekday number or null, and "text" = only the words you could read (or "").',
    'Return ONLY JSON in this shape: {"tasks":[{"t":"","w":null,"d":"","tm":"","n":"","c":""}],"unclear":[{"where":"","w":null,"text":""}]}',
  ].filter(Boolean).join('\n');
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

// media = [{ mime, data(base64) }]
async function callModel(model, prompt, media, extras = true) {
  const generationConfig = { responseMimeType: 'application/json', temperature: 0 };
  // רמת חשיבה בינונית: איזון בין מהירות לדיוק בקריאת כתב יד
  if (extras) {
    generationConfig.thinkingConfig = { thinkingLevel: 'medium' };
    generationConfig.mediaResolution = 'MEDIA_RESOLUTION_HIGH'; // יותר פרטים מכל תמונה
  }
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
        contents: [{ parts: [{ text: prompt }, ...media.map((m) => ({ inline_data: { mime_type: m.mime, data: m.data } }))] }],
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
  if (!res.ok && res.status === 400 && extras && /thinking|resolution/i.test(data?.error?.message || '')) {
    return callModel(model, prompt, media, false); // המודל לא תומך בהגדרות האלה — שולחים בלעדיהן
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
      cat: ['study', 'work', 'personal', 'home', 'sport'].includes(x.c) ? x.c : '',
    }));
  const unclear = rawUnclear
    .filter((x) => x && (x.where || x.text))
    .map((x) => ({ where: String(x.where || '').slice(0, 120), text: String(x.text || '').slice(0, 200), d: toDate(x) }));
  return { tasks, unclear };
}

// מנסה את המודלים לפי הסדר
async function run(prompt, media) {
  if (!hasGemini) throw new Error('חסר מפתח Gemini בקובץ config.js');
  let first = null;
  for (const model of GEMINI_MODELS) {
    try {
      return await callModel(model, prompt, media);
    } catch (e) {
      if (e.status === 401 || e.status === 403) throw new Error('מפתח Gemini לא תקין — בדוק את GEMINI_API_KEY');
      if (!e.status && !e.network) throw e; // התשובה לא הייתה JSON תקין
      first = first || e; // המודל לא זמין / נגמרה המכסה / לא ענה → מנסים את הבא
    }
  }
  throw first;
}

// מקבל תמונה (base64) ומחזיר { tasks: משימות שנקראו, unclear: דברים שלא הצלחנו לקרוא }
export function extractTasksFromImages(images, hints = []) {
  const h = hints.slice(0, 60);
  return run(buildPrompt(images.length, h), images.map((data) => ({ mime: 'image/jpeg', data })));
}

// הקלטה קולית: "מחר בחמש פגישה עם המנחה" → משימות
function buildVoicePrompt(hints) {
  const now = new Date();
  return [
    `Today is ${dateKey(now)} (${DAYS_EN[now.getDay()]}).`,
    'The audio is a person speaking (usually Hebrew) and listing tasks they need to do.',
    hints.length ? `Tasks this person often has (helps with names and words): ${hints.join(' | ')}` : '',
    'Extract every task. "t" = short task title in Hebrew. "n" = extra details that were said, otherwise "".',
    'Dates: if they say a weekday ("ביום שלישי") set "w" to its number (Sunday=0 … Saturday=6) and "d": "". For "היום"/"מחר"/"מחרתיים" or an exact date, put the date in "d" as YYYY-MM-DD and "w": null. No day mentioned → "w": null, "d": "".',
    'Times: "tm" as HH:MM 24h. In Hebrew speech "בחמש"/"בשש" without בבוקר usually means the afternoon (17:00, 18:00) unless it is clearly morning; "בשמונה בבוקר" = 08:00. No time → "".',
    '"c" = one of "study", "work", "personal", "home", "sport", or "" if unsure.',
    'If a part of the audio is not clear, put a short Hebrew description of it in "unclear" with "where" (for example "בהתחלה") and "text" = what you heard, instead of guessing.',
    'Return ONLY JSON: {"tasks":[{"t":"","w":null,"d":"","tm":"","n":"","c":""}],"unclear":[{"where":"","w":null,"text":""}]}',
  ].filter(Boolean).join('\n');
}

export function extractTasksFromAudio(base64, mime, hints = []) {
  return run(buildVoicePrompt(hints.slice(0, 60)), [{ mime, data: base64 }]);
}
