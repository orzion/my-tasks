export const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const p2 = (n) => String(n).padStart(2, '0');

export const dateKey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const timeKey = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;

export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// מתי המשימה (תאריך + שעה). בלי שעה = סוף היום.
export function dueDate(t) {
  if (!t.d) return null;
  const d = parseDate(t.d);
  if (t.tm) {
    const [h, m] = t.tm.split(':').map(Number);
    d.setHours(h, m, 0, 0);
  } else d.setHours(23, 59, 0, 0);
  return d;
}

// "היום" / "מחר" / "יום רביעי" + "3.12"
export function dayLabel(s) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = parseDate(s);
  const diff = Math.round((d - today) / 864e5);
  const name = diff === 0 ? 'היום' : diff === 1 ? 'מחר' : diff === -1 ? 'אתמול' : 'יום ' + DAY_NAMES[d.getDay()];
  return [name, `${d.getDate()}.${d.getMonth() + 1}`];
}

export const isValidDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(parseDate(s));
export const isValidTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

// משימות חוזרות
export const REPEATS = [['none', 'לא חוזרת'], ['daily', 'כל יום'], ['weekdays', 'ימי א׳–ה׳'], ['weekly', 'כל שבוע']];
export const repeatLabel = (rep) => (REPEATS.find(([k]) => k === rep) || [])[1] || '';

// התאריך הבא של משימה חוזרת: אחרי התאריך שלה, ולא לפני היום
export function nextOccurrence(from, rep) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = from ? parseDate(from) : new Date(today);
  const step = () => {
    if (rep === 'daily') d.setDate(d.getDate() + 1);
    else if (rep === 'weekly') d.setDate(d.getDate() + 7);
    else if (rep === 'weekdays') { do { d.setDate(d.getDate() + 1); } while (d.getDay() > 4); } // א׳–ה׳
  };
  step();
  while (d < today) step();
  return dateKey(d);
}
