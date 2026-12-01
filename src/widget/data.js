import AsyncStorage from '@react-native-async-storage/async-storage';
import { DAY_NAMES, dateKey, dueDate } from '../dates';

// העותק של המשימות שהווידג'ט קורא (האפליקציה מעדכנת אותו בכל שינוי)
export const SNAP_KEY = 'my-tasks:widget';

export async function readSnapshot() {
  try { return JSON.parse((await AsyncStorage.getItem(SNAP_KEY)) || 'null') || { tasks: [], mode: 'local', uid: null }; }
  catch { return { tasks: [], mode: 'local', uid: null }; }
}
export const writeSnapshot = (snap) => AsyncStorage.setItem(SNAP_KEY, JSON.stringify(snap)).catch(() => {});

const MAX = 8;

// מה להציג: משימות של היום + משימות פתוחות מימים שעברו (באיחור)
export function widgetProps(tasks) {
  const now = new Date();
  const today = dateKey(now);
  const todays = tasks.filter((t) => t.d === today);
  const overdue = tasks.filter((t) => !t.done && t.d && t.d < today);
  const list = [
    ...overdue.map((t) => ({ ...t, overdue: true })),
    ...todays
      .slice()
      .sort((a, b) => Number(a.done) - Number(b.done) || (a.tm || '99').localeCompare(b.tm || '99'))
      .map((t) => ({ ...t, overdue: !t.done && dueDate(t) < now })),
  ];
  return {
    dayTitle: `היום · יום ${DAY_NAMES[now.getDay()]} ${now.getDate()}.${now.getMonth() + 1}`,
    items: list.slice(0, MAX).map(({ id, t, tm, done, overdue: o }) => ({ id, t, tm, done: !!done, overdue: !!o })),
    doneCount: todays.filter((t) => t.done).length,
    total: todays.length,
    more: Math.max(0, list.length - MAX),
  };
}
