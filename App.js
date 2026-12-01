import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, I18nManager, Platform, Pressable, SectionList, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { prepareImages } from './src/shrink';
import { useTasks } from './src/useTasks';
import Login from './src/Login';
import TaskSheet from './src/TaskSheet';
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

const FILTERS = [['open', 'פתוחות'], ['done', 'בוצעו'], ['all', 'הכל']];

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
  const openEdit = (t, notes = false) => { setFocusNotes(notes); setEditing(t); };
  const closeEdit = () => setEditing(null);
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

  // מקבצים לפי יום: "היום", "מחר", "יום חמישי"... ו"בלי תאריך" בסוף
  const sections = useMemo(() => {
    const L = tasks
      .filter((t) => filter === 'all' || (filter === 'done' ? t.done : !t.done))
      .sort((a, b) => (a.d || '9999').localeCompare(b.d || '9999') || (a.tm || '99').localeCompare(b.tm || '99'));
    const out = [];
    for (const t of L) {
      const key = t.d || '';
      let sec = out[out.length - 1];
      if (!sec || sec.key !== key) { sec = { key, data: [] }; out.push(sec); }
      sec.data.push(t);
    }
    return out;
  }, [tasks, filter]);
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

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
      if (!found.length) {
        say(unclear.length ? `לא הצלחתי לקרוא את הדף (${unclear.length} פריטים לא ברורים) — נסה לצלם קרוב וחד יותר.` : 'לא מצאתי משימות בתמונה — נסה לצלם שוב, קרוב וחד יותר.', 7000);
        return;
      }
      await addTasks(found);
      setFilter('open');
      say(`✓ נוספו ${found.length} משימות` + (unclear.length ? ` · ${unclear.length} לא נקראו` : ''), 6000);
    } catch (e) {
      say(e.status === 429 ? 'נגמרה המכסה החינמית של Gemini לעכשיו — נסה שוב בעוד דקה.' : 'קריאת התמונה נכשלה: ' + (e.message || e), 7000);
    } finally { setBusy(false); }
  };

  if (mode === 'loading') return <View style={[S.grow, S.empty]}><ActivityIndicator color={C.acc} /></View>;
  if (mode === 'login') return <Login onSkip={chooseLocal} />;

  const pct = tasks.length ? doneCount / tasks.length : 0;
  const header = (
    <View style={{ paddingTop: 14, gap: 12 }}>
      <View style={S.card}>
        <Text style={S.h1}>המשימות שלי</Text>
        <Text style={S.sub}>יום {DAY_NAMES[now.getDay()]}, {now.getDate()}.{now.getMonth() + 1}</Text>
        {tasks.length ? (
          <>
            <View style={S.progressTrack}><View style={[S.progressFill, { width: `${Math.round(pct * 100)}%` }]} /></View>
            <Text style={[S.small, { marginTop: 6 }]}>
              {doneCount} מתוך {tasks.length} בוצעו{openCount ? ` · נשארו ${openCount}` : ' · כל הכבוד! 🎉'}
            </Text>
          </>
        ) : null}
      </View>

      <View style={[S.row, S.gap8]}>
        <Pressable style={S.bigBtn} onPress={() => scanPage(false)} accessibilityLabel="צלם דף משימות">
          <Text style={S.priTxt}>📷  צלם דף משימות</Text>
        </Pressable>
        {Platform.OS !== 'web' ? (
          <Pressable style={S.iconBtn} onPress={() => scanPage(true)} accessibilityLabel="תמונה מהגלריה"><Text style={S.iconBtnTxt}>🖼️</Text></Pressable>
        ) : null}
        <Pressable style={S.iconBtn} onPress={() => openEdit('new')} accessibilityLabel="משימה חדשה"><Text style={[S.iconBtnTxt, { fontSize: 26 }]}>＋</Text></Pressable>
      </View>

      <View style={S.seg}>
        {FILTERS.map(([k, l]) => {
          const n = k === 'open' ? openCount : k === 'done' ? doneCount : tasks.length;
          return (
            <Pressable key={k} style={[S.segItem, filter === k && S.segOn]} onPress={() => setFilter(k)}>
              <Text style={[S.segTxt, filter === k && S.segTxtOn]}>{l} {n ? `(${n})` : ''}</Text>
            </Pressable>
          );
        })}
      </View>
      {filter === 'done' && doneCount ? (
        <Pressable onPress={() => removeTasks(tasks.filter((t) => t.done).map((t) => t.id))} style={{ alignSelf: 'flex-start' }}>
          <Text style={S.link}>מחק את כל מה שבוצע</Text>
        </Pressable>
      ) : null}
    </View>
  );

  const renderSection = ({ section }) => {
    const label = section.key ? dayLabel(section.key) : null;
    const past = section.key && section.key < todayKey;
    return (
      <View style={S.secHead}>
        <Text style={[S.secTitle, past && { color: C.acc }]}>{label ? label[0] : 'בלי תאריך'}</Text>
        {label ? <Text style={S.small}>{label[1]}</Text> : null}
        <Text style={S.small}>· {section.data.length}</Text>
      </View>
    );
  };

  const renderRow = ({ item: t }) => {
    const due = dueDate(t);
    const late = !t.done && due && due < now;
    return (
      <View style={[S.taskCard, late && S.taskLate, t.done && S.taskDone]}>
        <View style={S.timeBox}>
          {t.tm ? <Text style={S.timeTxt}>{t.tm}</Text> : <Text style={S.allDay}>כל{'\n'}היום</Text>}
        </View>
        <Pressable style={S.grow} onPress={() => openEdit(t)}>
          <Text style={[S.ti, t.done && S.tiDone]}>{t.t}</Text>
          {t.n ? (
            <Text style={S.small} numberOfLines={2}>📝 {t.n}</Text>
          ) : !t.done ? (
            <Pressable onPress={() => openEdit(t, true)} hitSlop={8}><Text style={S.addNote}>+ הערה</Text></Pressable>
          ) : null}
          {late ? <Text style={S.late}>באיחור</Text> : null}
        </Pressable>
        <Pressable style={[S.pill, t.done && S.pillDone, late && S.pillLate]} onPress={() => updateTask(t.id, { done: !t.done })}
          accessibilityRole="checkbox" accessibilityState={{ checked: !!t.done }} hitSlop={8}>
          <Text style={[S.pillTxt, t.done && { color: '#fff' }, late && { color: C.acc }]}>{t.done ? '✓ בוצע' : 'לא בוצע'}</Text>
        </Pressable>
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
      <Text style={[S.sub, { textAlign: 'center' }]}>{filter === 'done' ? 'לחץ על "לא בוצע" ליד משימה כדי לסמן אותה.' : 'צלם דף משימות או הוסף משימה חדשה.'}</Text>
    </View>
  );

  return (
    <View style={S.wrap}>
      <SectionList
        sections={sections}
        keyExtractor={(t) => t.id}
        renderItem={renderRow}
        renderSectionHeader={renderSection}
        stickySectionHeadersEnabled={false}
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

      {busy ? (
        <View style={S.busy}>
          <View style={S.busyCard}>
            <ActivityIndicator size="large" color={C.acc} />
            <Text style={S.h3}>קורא את הדף…</Text>
            <Text style={S.sub}>{busyStart ? Math.round((Date.now() - busyStart) / 1000) + ' שניות' : ''}</Text>
          </View>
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
