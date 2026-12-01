import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, I18nManager, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { prepareImages } from './src/shrink';
import { useTasks } from './src/useTasks';
import Login from './src/Login';
import TaskSheet from './src/TaskSheet';
import ScanResult from './src/ScanResult';
import { extractTasksFromImages, hasGemini } from './src/gemini';
import { rescheduleAll, setupNotifications } from './src/notify';
import { DAY_NAMES, dayLabel, dueDate } from './src/dates';
import { hasFirebase } from './src/firebase';
import { C, S } from './src/styles';

// עברית מימין לשמאל בטלפון (נכנס לתוקף מהפתיחה השנייה של האפליקציה)
if (Platform.OS !== 'web' && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

const FILTERS = [['open', 'פתוחות'], ['all', 'הכל'], ['done', 'בוצעו']];

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={S.safe} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <Main />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Main() {
  const { mode, user, tasks, addTasks, updateTask, removeTasks, chooseLocal, logout } = useTasks();
  const [filter, setFilter] = useState('open');
  const [editing, setEditing] = useState(null); // null | 'new' | {draft} | task
  const [focusNotes, setFocusNotes] = useState(false);
  const [scan, setScan] = useState(null); // תוצאת הצילום האחרון לפופאפ
  const pendingScan = useRef(null); // הפופאפ מוסתר בזמן הוספה ידנית ונפתח שוב אחריה
  const openEdit = (t, notes = false) => { setFocusNotes(notes); setEditing(t); };
  const closeEdit = () => {
    setEditing(null);
    const p = pendingScan.current;
    pendingScan.current = null;
    if (p && p.unclear.length) setScan(p);
  };
  const [busy, setBusy] = useState(false);
  const [busyStart, setBusyStart] = useState(0);
  const [, setTick] = useState(0);
  useEffect(() => { if (!busy) return; const i = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(i); }, [busy]);
  const [toast, setToast] = useState('');
  const [now, setNow] = useState(new Date());
  const toastTimer = useRef(null);

  const say = (m, ms = 5000) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), ms);
  };

  // מרענן את "באיחור" כל דקה
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(i); }, []);

  // התראות: הרשאה פעם אחת, ותזמון מחדש בכל שינוי במשימות
  useEffect(() => { setupNotifications().catch(() => {}); }, []);
  useEffect(() => {
    if (mode !== 'cloud' && mode !== 'local') return;
    const h = setTimeout(() => rescheduleAll(tasks).catch(() => {}), 800);
    return () => clearTimeout(h);
  }, [tasks, mode]);

  const list = useMemo(() => {
    const L = tasks.filter((t) => filter === 'all' || (filter === 'done' ? t.done : !t.done));
    return L.sort((a, b) => (a.d || '9999').localeCompare(b.d || '9999') || (a.tm || '99').localeCompare(b.tm || '99'));
  }, [tasks, filter]);

  const doneCount = tasks.filter((t) => t.done).length;
  const openCount = tasks.length - doneCount;

  // צילום דף משימות → Gemini → הוספה אוטומטית
  const scanPage = async (fromGallery) => {
    if (!hasGemini) { say('כדי לצלם דפים צריך מפתח Gemini בקובץ config.js (ראה מדריך).', 7000); return; }
    try {
      let res;
      const opts = { mediaTypes: ['images'], quality: 0.9 };
      if (fromGallery || Platform.OS === 'web') {
        res = await ImagePicker.launchImageLibraryAsync(opts);
      } else {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) { say('צריך לאשר גישה למצלמה בהגדרות הטלפון.'); return; }
        res = await ImagePicker.launchCameraAsync(opts);
      }
      if (res.canceled || !res.assets?.[0]?.uri) return;
      setBusy(true);
      setBusyStart(Date.now());
      const images = await prepareImages(res.assets[0]);
      const hints = [...new Set(tasks.map((t) => t.t.trim()).filter((x) => x && x.length <= 40))];
      const { tasks: found, unclear } = await extractTasksFromImages(images, hints);
      if (!found.length && !unclear.length) { say('לא מצאתי משימות בתמונה — נסה לצלם שוב, קרוב וחד יותר.'); return; }
      if (found.length) await addTasks(found);
      setFilter('open');
      setScan({ tasks: found, unclear });
    } catch (e) {
      say(e.status === 429 ? 'נגמרה המכסה החינמית של Gemini לעכשיו — נסה שוב בעוד דקה.' : 'קריאת התמונה נכשלה: ' + (e.message || e), 7000);
    } finally { setBusy(false); }
  };

  if (mode === 'loading') return <View style={[S.grow, S.empty]}><ActivityIndicator color={C.acc} /></View>;
  if (mode === 'login') return <Login onSkip={chooseLocal} />;

  const header = (
    <View style={{ paddingTop: 16, gap: 14 }}>
      <View>
        <Text style={S.h1}>המשימות שלי</Text>
        <Text style={S.sub}>
          יום {DAY_NAMES[now.getDay()]}, {now.getDate()}.{now.getMonth() + 1} · {openCount ? `${openCount} משימות פתוחות` : 'אין משימות פתוחות'}
        </Text>
      </View>

      <View style={[S.row, S.gap8, { flexWrap: 'wrap' }]}>
        <Pressable style={[S.btn, S.pri, { flexGrow: 1 }]} onPress={() => scanPage(false)}>
          <Text style={S.priTxt}>📷 צלם דף משימות</Text>
        </Pressable>
        {Platform.OS !== 'web' ? (
          <Pressable style={[S.btn, S.ghost]} onPress={() => scanPage(true)}><Text style={S.ghostTxt}>מהגלריה</Text></Pressable>
        ) : null}
        <Pressable style={[S.btn, S.ghost]} onPress={() => openEdit('new')}><Text style={S.ghostTxt}>+ משימה</Text></Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[S.row, S.gap8]}>
        {FILTERS.map(([k, l]) => (
          <Pressable key={k} style={[S.chip, filter === k && S.chipOn]} onPress={() => setFilter(k)}>
            <Text style={[S.chipTxt, filter === k && S.chipTxtOn]}>{l}</Text>
          </Pressable>
        ))}
        {doneCount ? (
          <Pressable style={S.chip} onPress={() => removeTasks(tasks.filter((t) => t.done).map((t) => t.id))}>
            <Text style={[S.chipTxt, S.muted]}>נקה שבוצעו</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      {tasks.length ? <Text style={S.small}>{doneCount} מתוך {tasks.length} בוצעו</Text> : null}

      {list.length ? (
        <View style={S.thead}>
          <Text style={[S.th, S.cStatus]}>סטטוס</Text>
          <Text style={[S.th, S.cTask]}>משימה</Text>
          <Text style={[S.th, S.cDay]}>יום</Text>
          <Text style={[S.th, S.cTime]}>שעה</Text>
        </View>
      ) : null}
    </View>
  );

  const renderRow = ({ item: t }) => {
    const due = dueDate(t);
    const late = !t.done && due && due < now;
    const dl = t.d ? dayLabel(t.d) : null;
    return (
      <View style={[S.tr, t.done && S.trDone]}>
        <View style={S.cStatus}>
          <Pressable style={[S.st, t.done && S.stDone, late && S.stLate]} onPress={() => updateTask(t.id, { done: !t.done })}
            accessibilityRole="checkbox" accessibilityState={{ checked: !!t.done }} hitSlop={6}>
            <Text style={[S.stTxt, t.done && { color: '#fff' }, late && { color: C.acc }]}>{t.done ? '✓ בוצע' : 'לא בוצע'}</Text>
          </Pressable>
        </View>
        <Pressable style={S.cTask} onPress={() => openEdit(t)}>
          <Text style={[S.ti, t.done && S.tiDone]}>{t.t}</Text>
          {t.n ? (
            <Text style={S.small} numberOfLines={3}>📝 {t.n}</Text>
          ) : (
            <Pressable onPress={() => openEdit(t, true)} hitSlop={8}><Text style={[S.small, { color: C.acc }]}>+ הערה</Text></Pressable>
          )}
          {late ? <Text style={S.late}>באיחור</Text> : null}
        </Pressable>
        <View style={S.cDay}>
          {dl ? (<><Text style={S.txt}>{dl[0]}</Text><Text style={S.small}>{dl[1]}</Text></>) : <Text style={S.small}>בלי תאריך</Text>}
        </View>
        <View style={S.cTime}>
          {t.tm ? <Text style={S.time}>{t.tm}</Text> : <Text style={S.small}>כל היום</Text>}
        </View>
      </View>
    );
  };

  const footer = (
    <View style={{ paddingVertical: 28, gap: 4 }}>
      <Text style={S.small}>
        {mode === 'cloud' ? `מסונכרן בין הטלפון למחשב · ${user?.email || ''}` : hasFirebase ? 'נשמר רק במכשיר הזה' : 'נשמר רק במכשיר הזה (Firebase לא מוגדר)'}
      </Text>
      {Platform.OS === 'web' ? <Text style={S.small}>התראות מגיעות לטלפון, דרך האפליקציה.</Text> : null}
      {hasFirebase ? (
        <Pressable onPress={logout} style={{ alignSelf: 'flex-start' }}>
          <Text style={S.link}>{mode === 'cloud' ? 'התנתק' : 'התחבר לסנכרון'}</Text>
        </Pressable>
      ) : null}
    </View>
  );

  const empty = (
    <View style={S.empty}>
      <Text style={[S.h3, { textAlign: 'center' }]}>{filter === 'done' ? 'עוד לא סימנת משימות כבוצעות' : 'הכל נקי!'}</Text>
      <Text style={[S.sub, { textAlign: 'center' }]}>צלם דף משימות או הוסף משימה חדשה.</Text>
    </View>
  );

  return (
    <View style={S.wrap}>
      <FlatList
        data={list}
        keyExtractor={(t) => t.id}
        renderItem={renderRow}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        contentContainerStyle={S.pad}
      />

      <TaskSheet
        visible={!!editing}
        task={editing === 'new' ? null : editing}
        focusNotes={focusNotes}
        onClose={closeEdit}
        onSave={async (v) => {
          if (editing === 'new' || !editing.id) await addTasks([v]);
          else await updateTask(editing.id, v);
          closeEdit();
        }}
        onDelete={async () => { await removeTasks([editing.id]); setEditing(null); }}
      />

      <ScanResult
        result={scan}
        onClose={() => setScan(null)}
        onAddManual={(x) => {
          pendingScan.current = scan ? { ...scan, unclear: scan.unclear.filter((u) => u !== x) } : null;
          setScan(null);
          openEdit({ t: x.text || '', d: x.d || '', tm: '', n: x.where ? 'מהדף: ' + x.where : '' });
        }}
      />

      {busy ? (
        <View style={S.busy}>
          <ActivityIndicator size="large" color={C.acc} />
          <Text style={S.h3}>קורא את הדף…</Text>
          <Text style={S.sub}>{busyStart ? Math.round((Date.now() - busyStart) / 1000) + ' שניות' : ''}</Text>
        </View>
      ) : null}

      {toast ? (
        <View style={S.toast}>
          <Text style={S.toastTxt}>{toast}</Text>
          <Pressable onPress={() => setToast('')} hitSlop={10}><Text style={{ color: '#fff', fontSize: 15 }}>סגור</Text></Pressable>
        </View>
      ) : null}
    </View>
  );
}
