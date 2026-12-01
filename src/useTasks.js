import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, onSnapshot, updateDoc, writeBatch } from 'firebase/firestore';
import { auth, db, hasFirebase } from './firebase';

const LOCAL_KEY = 'my-tasks:list';
const MODE_KEY = 'my-tasks:mode';

const newId = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// כל הלוגיקה של שמירת המשימות:
// mode = 'loading' | 'login' (צריך להתחבר) | 'local' (רק במכשיר) | 'cloud' (מסונכרן ב-Firebase)
export function useTasks() {
  const [mode, setMode] = useState('loading');
  const [user, setUser] = useState(null);
  const [all, setTasks] = useState([]);
  const loaded = useRef(false);

  // התחלה: מחובר? אם לא — האם בחר לעבוד בלי סנכרון?
  useEffect(() => {
    const goLocal = async () => {
      try { setTasks(JSON.parse((await AsyncStorage.getItem(LOCAL_KEY)) || '[]')); } catch { setTasks([]); }
      loaded.current = true;
      setMode('local');
    };
    if (!hasFirebase) { goLocal(); return; }
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) setMode('cloud');
      else if ((await AsyncStorage.getItem(MODE_KEY)) === 'local') goLocal();
      else setMode('login');
    });
  }, []);

  // מצב ענן: מאזינים לשינויים בזמן אמת (מהטלפון ומהמחשב)
  useEffect(() => {
    if (mode !== 'cloud' || !user) return;
    return onSnapshot(collection(db, 'users', user.uid, 'tasks'), (snap) => {
      setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [mode, user]);

  // מצב מקומי: כשחוזרים לאפליקציה, טוענים מחדש (אולי סימנת משהו בווידג'ט)
  useEffect(() => {
    if (mode !== 'local') return;
    const sub = AppState.addEventListener('change', async (st) => {
      if (st !== 'active') return;
      try { setTasks(JSON.parse((await AsyncStorage.getItem(LOCAL_KEY)) || '[]')); } catch {}
    });
    return () => sub.remove();
  }, [mode]);

  // מצב מקומי: שומרים בטלפון בכל שינוי
  useEffect(() => {
    if (mode === 'local' && loaded.current) AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(all)).catch(() => {});
  }, [all, mode]);

  const ref = (id) => doc(db, 'users', user.uid, 'tasks', id);

  const addTasks = async (list) => {
    const items = list.map((x) => ({ t: x.t, d: x.d || '', tm: x.tm || '', n: x.n || '', rem: x.rem ?? 10, rep: x.rep || 'none', cat: x.cat || '', sub: Array.isArray(x.sub) ? x.sub : [], ...(x.doneAt ? { doneAt: x.doneAt } : {}), ...(x.series ? { series: x.series } : {}), done: !!x.done, created: Date.now(), id: newId() }));
    if (mode === 'cloud') {
      const b = writeBatch(db);
      items.forEach(({ id, ...data }) => b.set(ref(id), data));
      await b.commit();
    } else setTasks((prev) => [...prev, ...items]);
  };

  // ספירות לאחור (דדליינים) נשמרות באותו מקום כמו המשימות, עם kind: 'deadline'
  const addDeadline = async ({ t, d }) => {
    const id = newId();
    const item = { kind: 'deadline', t, d, created: Date.now() };
    if (mode === 'cloud') await writeBatch(db).set(ref(id), item).commit();
    else setTasks((prev) => [...prev, { id, ...item }]);
  };
  const deadlines = useMemo(() => all.filter((x) => x.kind === 'deadline').sort((a, b) => (a.d || '').localeCompare(b.d || '')), [all]);
  const onlyTasks = useMemo(() => all.filter((x) => x.kind !== 'deadline'), [all]);

  const updateTask = async (id, patch) => {
    if (mode === 'cloud') await updateDoc(ref(id), patch);
    else setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeTasks = async (ids) => {
    if (mode === 'cloud') {
      const b = writeBatch(db);
      ids.forEach((id) => b.delete(ref(id)));
      await b.commit();
    } else setTasks((prev) => prev.filter((t) => !ids.includes(t.id)));
  };

  const chooseLocal = async () => {
    await AsyncStorage.setItem(MODE_KEY, 'local');
    try { setTasks(JSON.parse((await AsyncStorage.getItem(LOCAL_KEY)) || '[]')); } catch {}
    loaded.current = true;
    setMode('local');
  };

  const logout = async () => {
    await AsyncStorage.removeItem(MODE_KEY);
    if (hasFirebase && auth.currentUser) await signOut(auth);
    else setMode(hasFirebase ? 'login' : 'local');
  };

  return { mode, user, tasks: onlyTasks, deadlines, addDeadline, addTasks, updateTask, removeTasks, chooseLocal, logout };
}
