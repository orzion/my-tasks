import AsyncStorage from '@react-native-async-storage/async-storage';
import { TasksWidget } from './TasksWidget';
import { readSnapshot, widgetProps, writeSnapshot } from './data';
import { nextOccurrence } from '../dates';

const LOCAL_KEY = 'my-tasks:list';
const newId = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// שומר את השינוי מהווידג'ט במקום שבו המשימות באמת נמצאות (בטלפון או ב-Firebase)
async function persistToggle(snap, task, done, next) {
  if (snap.mode === 'cloud' && snap.uid) {
    const { db, auth } = require('../firebase');
    const { doc, updateDoc, setDoc } = require('firebase/firestore');
    if (auth?.authStateReady) await auth.authStateReady();
    if (!auth?.currentUser) throw new Error('not signed in');
    await updateDoc(doc(db, 'users', snap.uid, 'tasks', task.id), { done, doneAt: done ? Date.now() : null });
    if (next) {
      const { id, ...data } = next;
      await setDoc(doc(db, 'users', snap.uid, 'tasks', id), data);
    }
  } else {
    const list = JSON.parse((await AsyncStorage.getItem(LOCAL_KEY)) || '[]');
    const out = list.map((t) => (t.id === task.id ? { ...t, done, doneAt: done ? Date.now() : null } : t));
    if (next) out.push(next);
    await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(out));
  }
}

export async function widgetTaskHandler(props) {
  const snap = await readSnapshot();
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(<TasksWidget {...widgetProps(snap.tasks)} />);
      break;
    case 'WIDGET_CLICK': {
      if (props.clickAction !== 'TOGGLE') break;
      const id = props.clickActionData?.id;
      const task = snap.tasks.find((t) => t.id === id);
      if (!task) break;
      const done = !task.done;
      // משימה חוזרת: יוצרים את הפעם הבאה, כמו באפליקציה
      let next = null;
      if (done && task.rep && task.rep !== 'none') {
        const series = task.series || task.id;
        const nd = nextOccurrence(task.d, task.rep);
        if (!snap.tasks.some((x) => (x.series || x.id) === series && x.d === nd && x.id !== task.id)) {
          const { id: _old, ...rest } = task;
          next = { ...rest, id: newId(), d: nd, done: false, series, created: Date.now(), sub: (task.sub || []).map((s) => ({ ...s, done: false })) };
        }
      }
      // מעדכנים מיד את התצוגה, ואחר כך שומרים
      snap.tasks = snap.tasks.map((t) => (t.id === id ? { ...t, done } : t)).concat(next ? [next] : []);
      await writeSnapshot(snap);
      props.renderWidget(<TasksWidget {...widgetProps(snap.tasks)} />);
      try {
        await persistToggle(snap, task, done, next);
      } catch {
        // לא הצלחנו לשמור (למשל אין אינטרנט) — מחזירים את המצב הקודם
        snap.tasks = snap.tasks.map((t) => (t.id === id ? { ...t, done: !done } : t)).filter((t) => !next || t.id !== next.id);
        await writeSnapshot(snap);
        props.renderWidget(<TasksWidget {...widgetProps(snap.tasks)} />);
      }
      break;
    }
    default:
      break;
  }
}
