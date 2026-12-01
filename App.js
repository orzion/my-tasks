import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, I18nManager, Platform, Pressable, ScrollView, SectionList, Text, View } from 'react-native';
import WeekBoard from './src/WeekBoard';
import EmptyArt from './src/EmptyArt';
import Stats from './src/Stats';
import { DeadlineCards, DeadlineSheet } from './src/Deadlines';
import * as Haptics from 'expo-haptics';
import DoneTitle from './src/DoneTitle';
import Confetti from './src/Confetti';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts, AmaticSC_700Bold } from '@expo-google-fonts/amatic-sc';
import { Rubik_400Regular, Rubik_500Medium, Rubik_700Bold } from '@expo-google-fonts/rubik';
import * as ImagePicker from 'expo-image-picker';
import { prepareImages } from './src/shrink';
import { useTasks } from './src/useTasks';
import Login from './src/Login';
import TaskSheet from './src/TaskSheet';
import SwipeRow, { justSwiped } from './src/SwipeRow';
import DateTimeField from './src/DateTimeField';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { extractTasksFromAudio, extractTasksFromImages, hasGemini } from './src/gemini';
import VoiceRecorder, { canRecord } from './src/VoiceRecorder';
import { rescheduleAll, setupNotifications } from './src/notify';
import { syncWidget } from './src/widgetSync';
import { DAY_NAMES, dateKey, dayLabel, dueDate, nextOccurrence, parseDate, repeatLabel } from './src/dates';
import { hasFirebase } from './src/firebase';
import { CATS, catColor, catName, useTheme } from './src/styles';

// עברית מימין לשמאל בטלפון (נכנס לתוקף מהפתיחה השנייה של האפליקציה)
if (Platform.OS !== 'web' && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

const FILTERS = [['open', 'פתוחות'], ['done', 'בוצעו'], ['all', 'הכל']];
const LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

// עיגול הסטטוס: קופץ כשמסמנים "בוצע"
function Check({ done, late, onPress, S }) {
  const scale = useRef(new Animated.Value(1)).current;
  const prev = useRef(done);
  useEffect(() => {
    if (prev.current === done) return;
    prev.current = done;
    if (done) {
      scale.setValue(0.6);
      Animated.spring(scale, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }).start();
    }
  }, [done, scale]);
  return (
    <Pressable onPress={onPress} hitSlop={10} style={{ alignItems: 'center' }}
      accessibilityRole="checkbox" accessibilityState={{ checked: !!done }} accessibilityLabel={done ? 'בוצע' : 'לא בוצע'}>
      <Animated.View style={[S.check, done && S.checkDone, late && S.checkLate, { transform: [{ scale }] }]}>
        {done ? <Text style={S.checkTxt}>✓</Text> : null}
      </Animated.View>
      <Text style={S.checkLbl}>{done ? 'בוצע' : 'לא בוצע'}</Text>
    </Pressable>
  );
}

const buzz = (kind) => {
  if (Platform.OS === 'web') return;
  (kind === 'success'
    ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  ).catch(() => {});
};

export default function App() {
  const { C, S } = useTheme();
  const [fontsReady] = useFonts({ AmaticSC_700Bold, Rubik_400Regular, Rubik_500Medium, Rubik_700Bold });
  if (!fontsReady) return <View style={{ flex: 1, backgroundColor: C.paper }} />;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={S.safe} edges={['top', 'bottom']}>
        <StatusBar style="auto" />
        <Main />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Main() {
  const { C, S } = useTheme();
  const { mode, user, tasks, deadlines, addDeadline, addTasks, updateTask, removeTasks, chooseLocal, logout } = useTasks();
  const [dlEdit, setDlEdit] = useState(null); // ספירה לאחור בעריכה
  const [filter, setFilter] = useState('open');
  const [selDay, setSelDay] = useState(null); // יום שנבחר ברצועת הימים
  const [party, setParty] = useState(0); // קונפטי
  const [view, setView] = useState('list'); // 'list' | 'week'
  const [weekOffset, setWeekOffset] = useState(0);
  useEffect(() => { AsyncStorage.getItem('my-tasks:view').then((v) => v && setView(v)).catch(() => {}); }, []);
  const changeView = (v) => { setView(v); AsyncStorage.setItem('my-tasks:view', v).catch(() => {}); };
  const [editing, setEditing] = useState(null); // null | 'new' | {draft} | task
  const [focusNotes, setFocusNotes] = useState(false);
  const openEdit = (t, notes = false) => { if (justSwiped()) return; setFocusNotes(notes); setEditing(t); };
  const closeEdit = () => setEditing(null);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState('קורא את הדף…');
  const [recording, setRecording] = useState(false);
  const [busyStart, setBusyStart] = useState(0);
  const [, setTick] = useState(0);
  useEffect(() => { if (!busy) return; const i = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(i); }, [busy]);
  const [toast, setToast] = useState(null); // { msg, action?: { label, fn } }
  const [now, setNow] = useState(new Date());
  const toastTimer = useRef(null);

  const say = (msg, ms = 5000, action = null) => {
    setToast({ msg, action });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  };

  // סיכום בוקר — הגדרה של הטלפון הזה (שעה + פעיל/כבוי)
  const [morning, setMorning] = useState({ on: true, time: '08:00' });
  const morningLoaded = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem('my-tasks:morning')
      .then((v) => { if (v) setMorning(JSON.parse(v)); })
      .catch(() => {})
      .finally(() => { morningLoaded.current = true; });
  }, []);
  const changeMorning = (patch) => {
    const next = { ...morning, ...patch };
    setMorning(next);
    AsyncStorage.setItem('my-tasks:morning', JSON.stringify(next)).catch(() => {});
  };

  // מרענן את "באיחור" כל דקה
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(i); }, []);

  // התראות: הרשאה פעם אחת, ותזמון מחדש בכל שינוי במשימות
  useEffect(() => { setupNotifications().catch(() => {}); }, []);
  useEffect(() => {
    if (mode !== 'cloud' && mode !== 'local') return;
    const h = setTimeout(() => {
      rescheduleAll(tasks, morning).catch(() => {});
      syncWidget(tasks, mode, user?.uid).catch(() => {});
    }, 800);
    return () => clearTimeout(h);
  }, [tasks, mode, morning]);

  // סימון בוצע. במשימה חוזרת — יוצרים לבד את הפעם הבאה
  const toggleDone = async (t) => {
    const done = !t.done;
    buzz('light');
    // סיימת את כל המשימות של היום? 🎉
    const today = dateKey(new Date());
    const todays = tasks.filter((x) => x.d === today);
    if (done && t.d === today && todays.every((x) => (x.id === t.id ? true : x.done))) {
      setTimeout(() => { setParty((p) => p + 1); buzz('success'); say('🎉 סיימת את כל המשימות של היום!', 4000); }, 350);
    }
    await updateTask(t.id, { done, doneAt: done ? Date.now() : null });
    if (done && t.rep && t.rep !== 'none') {
      const series = t.series || t.id;
      const nd = nextOccurrence(t.d, t.rep);
      const exists = tasks.some((x) => (x.series || x.id) === series && x.d === nd && x.id !== t.id);
      if (!exists) {
        await addTasks([{ t: t.t, d: nd, tm: t.tm, n: t.n, rem: t.rem, rep: t.rep, cat: t.cat, sub: (t.sub || []).map((x) => ({ ...x, done: false })), series }]);
        say(`🔁 הפעם הבאה נוספה: ${dayLabel(nd).join(' · ')}`, 4000);
      }
    }
  };

  // דחייה: מעביר משימה (או כמה) למחר / להיום, עם "בטל"
  const moveTo = async (list, days) => {
    const d = new Date(); d.setDate(d.getDate() + days);
    const k = dateKey(d);
    const before = list.map((t) => ({ id: t.id, d: t.d }));
    for (const t of list) await updateTask(t.id, { d: k });
    buzz('light');
    const where = days === 0 ? 'להיום' : 'למחר';
    say(list.length === 1 ? `↷ "${list[0].t}" הועברה ${where}` : `↷ ${list.length} משימות הועברו ${where}`, 6000, {
      label: 'בטל',
      fn: async () => { for (const b of before) await updateTask(b.id, { d: b.d }); },
    });
  };

  // מחיקה בהחלקה, עם "בטל"
  const deleteWithUndo = async (t) => {
    await removeTasks([t.id]);
    const { id, ...data } = t;
    say(`נמחקה: ${t.t}`, 6000, { label: 'בטל', fn: () => addTasks([data]) });
  };

  // מקבצים לפי יום: "היום", "מחר", "יום חמישי"... ו"בלי תאריך" בסוף
  const sections = useMemo(() => {
    const L = tasks
      .filter((t) => filter === 'all' || (filter === 'done' ? t.done : !t.done))
      .filter((t) => !selDay || t.d === selDay)
      .sort((a, b) => (a.d || '9999').localeCompare(b.d || '9999') || (a.tm || '99').localeCompare(b.tm || '99'));
    const out = [];
    for (const t of L) {
      const key = t.d || '';
      let sec = out[out.length - 1];
      if (!sec || sec.key !== key) { sec = { key, data: [] }; out.push(sec); }
      sec.data.push(t);
    }
    return out;
  }, [tasks, filter, selDay]);
  const todayKey = dateKey(now);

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
      setBusyLabel('קורא את הדף…');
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
      setSelDay(null);
      say(`✓ נוספו ${found.length} משימות` + (unclear.length ? ` · ${unclear.length} לא נקראו` : ''), 6000);
    } catch (e) {
      say(e.status === 429 ? 'נגמרה המכסה החינמית של Gemini לעכשיו — נסה שוב בעוד דקה.' : 'קריאת התמונה נכשלה: ' + (e.message || e), 7000);
    } finally { setBusy(false); }
  };

  // הקלטה קולית → Gemini → משימות
  const startVoice = () => {
    if (!hasGemini) { say('כדי להקליט משימות צריך מפתח Gemini (ראה מדריך).', 7000); return; }
    setRecording(true);
  };
  const onVoice = async ({ base64, mime }) => {
    setRecording(false);
    setBusyLabel('מבין את ההקלטה…');
    setBusy(true);
    setBusyStart(Date.now());
    try {
      const hints = [...new Set(tasks.map((t) => t.t.trim()).filter((x) => x && x.length <= 40))];
      const { tasks: found, unclear } = await extractTasksFromAudio(base64, mime, hints);
      if (!found.length) { say('לא שמעתי משימות בהקלטה — נסה שוב, קרוב יותר לטלפון.', 6000); return; }
      await addTasks(found);
      setFilter('open');
      setSelDay(null);
      say(`🎙️ נוספו ${found.length === 1 ? 'משימה: ' + found[0].t : found.length + ' משימות'}` + (unclear.length ? ` · ${unclear.length} חלקים לא היו ברורים` : ''), 6000);
    } catch (e) {
      say(e.status === 429 ? 'נגמרה המכסה החינמית של Gemini לעכשיו — נסה שוב בעוד דקה.' : 'לא הצלחתי להבין את ההקלטה: ' + (e.message || e), 7000);
    } finally { setBusy(false); }
  };

  if (mode === 'loading') return <View style={[S.grow, S.empty]}><ActivityIndicator color={C.acc} /></View>;
  if (mode === 'login') return <Login onSkip={chooseLocal} />;

  const pct = tasks.length ? doneCount / tasks.length : 0;
  const lateList = tasks.filter((t) => !t.done && t.d && dueDate(t) < now);
  // השבוע הנוכחי, מיום ראשון עד שבת — כמו העמודות בדף
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - now.getDay() + i);
    const k = dateKey(d);
    return { k, i, num: d.getDate(), open: tasks.filter((t) => !t.done && t.d === k).length };
  });

  const header = (
    <View style={{ paddingTop: 10 }}>
      <Text style={S.h1}>המשימות שלי</Text>
      <Text style={S.dateLine}>יום {DAY_NAMES[now.getDay()]} · {now.getDate()}.{now.getMonth() + 1}</Text>
      <DeadlineCards deadlines={deadlines} onOpen={setDlEdit} onAdd={setDlEdit} />
      {tasks.length ? (
        <View style={S.progRow}>
          <View style={S.progTrack}><View style={[S.progFill, { width: `${Math.max(4, Math.round(pct * 100))}%` }]} /></View>
          <Text style={S.progTxt}>{doneCount}/{tasks.length} בוצעו{openCount ? '' : ' 🎉'}</Text>
        </View>
      ) : null}

      <View style={S.week}>
        {week.map((d) => (
          <Pressable key={d.k} style={S.dayCol} onPress={() => setSelDay(selDay === d.k ? null : d.k)}
            accessibilityLabel={`יום ${DAY_NAMES[d.i]}, ${d.open} משימות`}>
            <View style={[S.dayLetter, d.k === todayKey && S.dayToday, selDay === d.k && S.daySel]}>
              <Text style={S.dayLetterTxt}>{LETTERS[d.i]}</Text>
            </View>
            <Text style={S.dayNum}>{d.num}</Text>
            <View style={S.dayDots}>{Array.from({ length: Math.min(d.open, 4) }, (_, j) => <View key={j} style={S.dot} />)}</View>
          </Pressable>
        ))}
      </View>

      <View style={S.actions}>
        <Pressable style={S.sticky} onPress={() => scanPage(false)} accessibilityLabel="צלם דף משימות">
          <Text style={S.stickyTxt}>📷 צלם דף משימות</Text>
        </Pressable>
      </View>
      <View style={S.actions2}>
        {canRecord ? (
          <Pressable style={S.smBtn} onPress={startVoice} accessibilityLabel="הקלטה קולית">
            <Text style={S.smIcon}>🎙️</Text><Text style={S.smLbl}>הקלטה</Text>
          </Pressable>
        ) : null}
        {Platform.OS !== 'web' ? (
          <Pressable style={S.smBtn} onPress={() => scanPage(true)} accessibilityLabel="תמונה מהגלריה">
            <Text style={S.smIcon}>🖼️</Text><Text style={S.smLbl}>מהגלריה</Text>
          </Pressable>
        ) : null}
        <Pressable style={S.smBtn} onPress={() => openEdit(selDay ? { t: '', d: selDay, tm: '', n: '' } : 'new')} accessibilityLabel="משימה חדשה">
          <Text style={[S.smIcon, { color: C.ink }]}>＋</Text><Text style={S.smLbl}>משימה</Text>
        </Pressable>
      </View>

      <View style={S.viewSw}>
        {[['list', '📋 רשימה'], ['week', '🗓️ שבוע'], ['stats', '📊 סטטיסטיקה']].map(([k, l]) => (
          <Pressable key={k} style={[S.viewSwItem, view === k && S.viewSwOn]} onPress={() => changeView(k)}>
            <Text style={[S.viewSwTxt, view === k && S.viewSwTxtOn]}>{l}</Text>
          </Pressable>
        ))}
      </View>

      {view === 'list' ? (<>
      {lateList.length ? (
        <View style={S.lateBanner}>
          <Text style={S.lateTxt}>⚠️ {lateList.length === 1 ? 'משימה אחת באיחור' : `${lateList.length} משימות באיחור`}</Text>
          <View style={[S.row, S.gap8]}>
            {lateList.some((t) => t.d < todayKey) ? (
              <Pressable style={S.miniBtn} onPress={() => moveTo(lateList.filter((t) => t.d < todayKey), 0)}><Text style={S.miniBtnTxt}>העבר להיום</Text></Pressable>
            ) : null}
            <Pressable style={S.miniBtn} onPress={() => moveTo(lateList, 1)}><Text style={S.miniBtnTxt}>↷ העבר הכל למחר</Text></Pressable>
          </View>
        </View>
      ) : null}
      <View style={S.tabs}>
        {FILTERS.map(([k, l]) => {
          const n = k === 'open' ? openCount : k === 'done' ? doneCount : tasks.length;
          return (
            <Pressable key={k} style={S.tab} onPress={() => setFilter(k)}>
              {filter === k ? <View style={S.tabMark} /> : null}
              <Text style={[S.tabTxt, filter === k && S.tabTxtOn]}>{l} {n}</Text>
            </Pressable>
          );
        })}
      </View>
      {selDay ? (
        <Pressable onPress={() => setSelDay(null)} style={{ alignSelf: 'flex-start' }}>
          <Text style={S.link}>מציג רק את יום {DAY_NAMES[parseDate(selDay).getDay()]} · הצג הכל ✕</Text>
        </Pressable>
      ) : null}
      {filter === 'done' && doneCount ? (
        <Pressable onPress={() => removeTasks(tasks.filter((t) => t.done).map((t) => t.id))} style={{ alignSelf: 'flex-start' }}>
          <Text style={S.link}>מחק את כל מה שבוצע</Text>
        </Pressable>
      ) : null}
      </>) : null}
    </View>
  );

  const renderSection = ({ section }) => {
    const label = section.key ? dayLabel(section.key) : null;
    const past = section.key && section.key < todayKey;
    return (
      <View style={S.secHead}>
        <View style={[S.secBadge, past && { borderColor: C.late }]}>
          <Text style={[S.secBadgeTxt, past && { color: C.late }]}>{section.key ? LETTERS[parseDate(section.key).getDay()] : '✎'}</Text>
        </View>
        <Text style={[S.secTitle, past && { color: C.late }]}>{label ? label[0] : 'בלי תאריך'}</Text>
        {label ? <Text style={S.small}>{label[1]}</Text> : null}
      </View>
    );
  };

  const renderRow = ({ item: t }) => {
    const due = dueDate(t);
    const late = !t.done && due && due < now;
    return (
      <SwipeRow done={!!t.done} onDone={() => toggleDone(t)} onDelete={() => deleteWithUndo(t)}>
      <View style={S.taskRow}>
        <View style={[S.catBar, { backgroundColor: catColor(t.cat) || 'transparent' }]} />
        <View style={S.timeCol}>
          {t.tm ? (
            <View style={[S.timeMark, late && S.timeMarkLate, t.done && { backgroundColor: 'transparent' }]}>
              <Text style={[S.timeTxt, t.done && { color: C.mut }]}>{t.tm}</Text>
            </View>
          ) : <Text style={S.allDay}>כל היום</Text>}
        </View>
        <Pressable style={S.grow} onPress={() => openEdit(t)}>
          <DoneTitle text={t.t} done={!!t.done} style={S.ti} doneStyle={S.tiDone} color={C.pink} />
          {catColor(t.cat) ? <Text style={[S.catLbl, { color: catColor(t.cat) }]}>● {catName(t.cat)}</Text> : null}
          {t.n ? <Text style={S.note} numberOfLines={2}>{t.n}</Text> : null}
          {!t.done ? (
            <View style={S.rowActs}>
              {!t.n ? <Pressable onPress={() => openEdit(t, true)} hitSlop={8}><Text style={S.addNote}>✎ הערה</Text></Pressable> : null}
              {t.d !== dateKey(new Date(now.getTime() + 864e5)) ? (
                <Pressable onPress={() => !justSwiped() && moveTo([t], 1)} hitSlop={8}><Text style={S.addNote}>↷ למחר</Text></Pressable>
              ) : null}
            </View>
          ) : null}
          {t.sub && t.sub.length ? (
            <View style={{ marginTop: 6, gap: 2 }}>
              {t.sub.slice(0, 6).map((x) => (
                <Pressable key={x.id} style={[S.row, S.gap8, { paddingVertical: 3 }]} hitSlop={4}
                  onPress={() => !justSwiped() && updateTask(t.id, { sub: t.sub.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)) })}>
                  <View style={[S.subBox, S.subBoxSm, x.done && S.subBoxDone]}>{x.done ? <Text style={[S.subTick, { fontSize: 11 }]}>✓</Text> : null}</View>
                  <Text style={[S.note, S.grow, { marginTop: 0 }, x.done && { textDecorationLine: 'line-through' }]}>{x.t}</Text>
                </Pressable>
              ))}
              <Text style={S.subCount}>{t.sub.filter((x) => x.done).length}/{t.sub.length} שלבים{t.sub.length > 6 ? ` · ועוד ${t.sub.length - 6}` : ''}</Text>
            </View>
          ) : null}
          {t.rep && t.rep !== 'none' ? <Text style={S.note}>🔁 {repeatLabel(t.rep)}</Text> : null}
          {late ? <Text style={S.late}>באיחור</Text> : null}
        </Pressable>
        <Check done={!!t.done} late={late} S={S} onPress={() => !justSwiped() && toggleDone(t)} />
        <Pressable onPress={() => !justSwiped() && deleteWithUndo(t)} hitSlop={8} style={S.trash} accessibilityLabel={`מחק את ${t.t}`}>
          <Text style={S.trashTxt}>🗑</Text>
        </Pressable>
      </View>
      </SwipeRow>
    );
  };

  const footer = (
    <View style={S.footer}>
      {Platform.OS !== 'web' ? (
        <View style={S.morningBox}>
          <Text style={S.h3}>☀️ סיכום בוקר</Text>
          <Text style={S.small}>התראה כל בוקר עם המשימות של היום.</Text>
          <View style={[S.row, S.gap8, { marginTop: 8 }]}>
            <Pressable style={[S.chip, morning.on && S.chipOn]} onPress={() => changeMorning({ on: !morning.on })}>
              <Text style={[S.chipTxt, morning.on && S.chipTxtOn]}>{morning.on ? 'פעיל ✓' : 'כבוי'}</Text>
            </Pressable>
            {morning.on ? (
              <View style={{ width: 130 }}>
                <DateTimeField mode="time" value={morning.time} onChange={(v) => v && changeMorning({ time: v })} />
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
      <Text style={[S.small, { marginTop: 14 }]}>טיפ: החלק משימה ימינה כדי לסמן "בוצע", ושמאלה כדי למחוק.</Text>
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
      <EmptyArt kind={filter === 'done' ? 'none' : 'clear'} />
      <Text style={[S.h3, { textAlign: 'center' }]}>{filter === 'done' ? 'עוד לא סימנת משימות כבוצעות' : selDay ? 'יום פנוי!' : tasks.length ? 'הכל בוצע! אפשר לנוח ☕' : 'הדף ריק'}</Text>
      <Text style={[S.sub, { textAlign: 'center' }]}>{filter === 'done' ? 'לחץ על העיגול ליד משימה כדי לסמן שבוצעה.' : selDay ? 'אין משימות ביום הזה.' : 'צלם דף משימות או הוסף משימה חדשה.'}</Text>
    </View>
  );

  return (
    <View style={S.wrap}>
      {view === 'stats' ? (
        <ScrollView contentContainerStyle={S.pad}>
          {header}
          <Stats tasks={tasks} now={now} />
          {footer}
        </ScrollView>
      ) : view === 'week' ? (
        <ScrollView contentContainerStyle={S.pad}>
          {header}
          <WeekBoard
            tasks={tasks}
            offset={weekOffset}
            setOffset={setWeekOffset}
            now={now}
            onOpen={(t) => openEdit(t)}
            onToggle={(t) => toggleDone(t)}
            onDelete={(t) => deleteWithUndo(t)}
            onAdd={(d) => openEdit({ t: '', d, tm: '', n: '' })}
          />
          {footer}
        </ScrollView>
      ) : (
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
      )}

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
        onDelete={async () => { const t = editing; setEditing(null); await deleteWithUndo(t); }}
        onPostpone={async () => { const t = editing; setEditing(null); await moveTo([t], 1); }}
      />

      {busy ? (
        <View style={S.busy}>
          <View style={S.busyCard}>
            <ActivityIndicator size="large" color={C.onMark} />
            <Text style={S.busyText}>{busyLabel}</Text>
            <Text style={[S.sub, { color: C.onMark }]}>{busyStart ? Math.round((Date.now() - busyStart) / 1000) + ' שניות' : ''}</Text>
          </View>
        </View>
      ) : null}

      <DeadlineSheet
        item={dlEdit}
        onClose={() => setDlEdit(null)}
        onSave={async (v) => { if (dlEdit.id) await updateTask(dlEdit.id, v); else await addDeadline(v); setDlEdit(null); }}
        onDelete={async () => { await removeTasks([dlEdit.id]); setDlEdit(null); }}
      />

      {recording ? (
        <VoiceRecorder
          onResult={onVoice}
          onCancel={() => setRecording(false)}
          onError={(m) => { setRecording(false); say(m, 6000); }}
        />
      ) : null}

      {party ? <Confetti key={party} onDone={() => setParty(0)} /> : null}

      {toast ? (
        <View style={S.toast}>
          <Text style={S.toastTxt}>{toast.msg}</Text>
          {toast.action ? (
            <Pressable onPress={() => { toast.action.fn(); setToast(null); }} hitSlop={10}>
              <Text style={{ color: C.yellow, fontSize: 16, fontFamily: 'Rubik_700Bold' }}>{toast.action.label}</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => setToast(null)} hitSlop={10}><Text style={{ color: '#fff', fontSize: 15, fontFamily: 'Rubik_400Regular' }}>✕</Text></Pressable>
        </View>
      ) : null}
    </View>
  );
}
