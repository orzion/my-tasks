import { I18nManager, StyleSheet, useColorScheme } from 'react-native';

// עברית מימין לשמאל: אם המערכת כבר במצב RTL — "row" זורם מימין; אחרת הופכים ידנית
const RTL = I18nManager.isRTL;
export const ROW = RTL ? 'row' : 'row-reverse';
const TXT = RTL ? {} : { textAlign: 'right' };

// העיצוב לקוח מהדף שעל הקיר: נייר, דיו כחול כהה, טוש ורוד לימים ומרקר צהוב לשעות
const LIGHT = {
  dark: false,
  paper: '#fffdf8', bg: '#ffffff', ink: '#1f2347', mut: '#7a7d93', line: '#ebe5d6', card: '#f6f2e8',
  pink: '#e0397b', pinkBg: '#fde8f1', yellow: '#ffe14d', late: '#d93a2b', lateBg: '#ffd9d3',
  onMark: '#1f2347', // טקסט על מרקר צהוב
  overlay: 'rgba(31,35,71,0.45)',
};
// מצב לילה: הדף הופך לכחול-דיו, והטוש והמרקר "זוהרים"
const DARK = {
  dark: true,
  paper: '#14182e', bg: '#1d2242', ink: '#f2eee2', mut: '#9a9db9', line: '#2b3159', card: '#232a50',
  pink: '#ff5c9d', pinkBg: '#4a1f37', yellow: '#ffd83d', late: '#ff6b5b', lateBg: '#5a2330',
  onMark: '#1f2347',
  overlay: 'rgba(0,0,0,0.6)',
};
for (const P of [LIGHT, DARK]) { P.acc = P.pink; P.ok = P.pink; }

// צבע לכל סוג משימה
export const CATS = [
  ['study', 'לימודים', '#3b6fd8'],
  ['work', 'עבודה', '#1f9d6b'],
  ['personal', 'אישי', '#f08a24'],
  ['home', 'בית', '#8b5cf6'],
  ['sport', 'ספורט', '#0fb5ae'],
];
export const catColor = (c) => (CATS.find(([k]) => k === c) || [])[2] || null;
export const catName = (c) => (CATS.find(([k]) => k === c) || [])[1] || '';

export const F = {
  marker: 'AmaticSC_700Bold',
  regular: 'Rubik_400Regular',
  medium: 'Rubik_500Medium',
  bold: 'Rubik_700Bold',
};

function build(C) {
const raw = {
  safe: { flex: 1, backgroundColor: C.paper },
  wrap: { flex: 1, width: '100%', maxWidth: 820, alignSelf: 'center' },
  pad: { paddingHorizontal: 18 },
  h1: { fontFamily: F.marker, fontSize: 52, lineHeight: 58, color: C.ink, writingDirection: 'rtl', ...TXT },
  h3: { fontFamily: F.marker, fontSize: 34, lineHeight: 40, color: C.ink, writingDirection: 'rtl', ...TXT },
  sub: { fontSize: 15, color: C.mut, writingDirection: 'rtl', ...TXT },
  txt: { color: C.ink, fontSize: 16, writingDirection: 'rtl', ...TXT },
  muted: { color: C.mut },
  small: { fontSize: 13, color: C.mut, writingDirection: 'rtl', ...TXT },
  row: { flexDirection: ROW, alignItems: 'center' },
  gap8: { gap: 8 },
  grow: { flex: 1 },

  // כפתורים כלליים (גם בחלונות)
  btn: { minHeight: 48, borderRadius: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  pri: { backgroundColor: C.ink },
  priTxt: { color: C.paper, fontSize: 16, fontWeight: '700' },
  ghost: { borderWidth: 2, borderColor: C.ink },
  ghostTxt: { color: C.ink, fontSize: 16, fontWeight: '500' },
  link: { color: C.pink, fontSize: 15, paddingHorizontal: 6, paddingVertical: 10, fontWeight: '500' },
  chip: { borderWidth: 2, borderColor: C.line, borderRadius: 99, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center', backgroundColor: C.bg },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipTxt: { fontSize: 15, color: C.ink },
  chipTxtOn: { color: C.paper },

  // ===== ראש המסך =====
  dateLine: { fontSize: 15, color: C.mut, marginTop: -4, writingDirection: 'rtl', ...TXT },
  progRow: { flexDirection: ROW, alignItems: 'center', gap: 10, marginTop: 12 },
  progTrack: { flex: 1, height: 12, borderRadius: 6, backgroundColor: C.card, overflow: 'hidden', transform: [{ rotate: '-0.6deg' }] },
  progFill: { height: 12, borderRadius: 6, backgroundColor: C.yellow },
  progTxt: { fontSize: 14, color: C.ink, fontWeight: '500' },

  // רצועת הימים א׳–ש׳, כמו בראש הדף
  week: { flexDirection: ROW, justifyContent: 'space-between', marginTop: 18 },
  dayCol: { alignItems: 'center', gap: 2, minWidth: 42, paddingVertical: 4 },
  dayLetter: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  dayToday: { backgroundColor: C.yellow },
  daySel: { borderColor: C.ink },
  dayLetterTxt: { fontFamily: F.marker, fontSize: 30, lineHeight: 36, color: C.pink },
  dayNum: { fontSize: 12, color: C.mut },
  dayDots: { flexDirection: 'row', gap: 3, height: 6 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.ink },

  // כפתור הצילום: פתק צהוב מודבק
  actions: { flexDirection: ROW, alignItems: 'stretch', gap: 10, marginTop: 18 },
  sticky: { flex: 1, minHeight: 64, backgroundColor: C.yellow, borderRadius: 6, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-1.2deg' }],
    shadowColor: '#7a6400', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  stickyTxt: { fontFamily: F.marker, fontSize: 32, lineHeight: 38, color: C.onMark },
  actions2: { flexDirection: ROW, gap: 10, marginTop: 12 },
  smBtn: { flex: 1, minHeight: 52, borderRadius: 12, borderWidth: 2, borderColor: C.ink, flexDirection: ROW, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.bg },
  smIcon: { fontSize: 20 },
  smLbl: { fontSize: 15, color: C.ink, fontWeight: '500' },
  sqBtn: { width: 64, minHeight: 64, borderRadius: 14, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  sqBtnTxt: { fontSize: 24, color: C.ink },

  // סינון: מילים בטוש עם קו מרקר מתחת לנבחר
  tabs: { flexDirection: ROW, gap: 22, marginTop: 20, borderBottomWidth: 1.5, borderBottomColor: C.line },
  tab: { paddingBottom: 6, minHeight: 44, justifyContent: 'flex-end' },
  tabTxt: { fontFamily: F.marker, fontSize: 28, lineHeight: 32, color: C.mut },
  tabTxtOn: { color: C.ink },
  tabMark: { position: 'absolute', left: -4, right: -4, bottom: 4, height: 10, backgroundColor: C.pink, opacity: 0.28, borderRadius: 3, transform: [{ rotate: '-1deg' }] },

  // כותרת יום
  secHead: { flexDirection: ROW, alignItems: 'center', gap: 10, paddingTop: 22, paddingBottom: 4 },
  secBadge: { width: 40, height: 40, borderRadius: 20, borderWidth: 2.5, borderColor: C.pink, alignItems: 'center', justifyContent: 'center' },
  secBadgeTxt: { fontFamily: F.marker, fontSize: 28, lineHeight: 34, color: C.pink },
  secTitle: { fontFamily: F.marker, fontSize: 32, lineHeight: 38, color: C.ink, writingDirection: 'rtl', ...TXT },

  // שורת משימה על "דף שורות"
  taskRow: { flexDirection: ROW, alignItems: 'center', gap: 10, paddingVertical: 14, borderBottomWidth: 1.5, borderBottomColor: C.line },
  timeCol: { width: 64, alignItems: 'center' },
  timeMark: { backgroundColor: C.yellow, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 3, transform: [{ rotate: '-2deg' }] },
  timeMarkLate: { backgroundColor: C.lateBg },
  timeTxt: { fontSize: 17, color: C.onMark, fontWeight: '700', fontVariant: ['tabular-nums'] },
  allDay: { fontFamily: F.marker, fontSize: 22, lineHeight: 26, color: C.mut },
  ti: { fontSize: 17, color: C.ink, fontWeight: '500', writingDirection: 'rtl', ...TXT },
  tiDone: { color: C.mut },
  subBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  subBoxSm: { width: 17, height: 17, borderRadius: 5, borderWidth: 1.5 },
  subBoxDone: { backgroundColor: C.pink, borderColor: C.pink },
  subTick: { color: '#fff', fontSize: 13, fontWeight: '700' },
  subCount: { fontSize: 12, color: C.pink, fontWeight: '500', marginTop: 2, writingDirection: 'rtl', ...TXT },
  // תצוגת שבוע
  wkCol: { backgroundColor: C.card, borderRadius: 12, padding: 8, gap: 6, minHeight: 260 },
  wkColToday: { borderWidth: 2, borderColor: C.yellow },
  wkCard: { backgroundColor: C.bg, borderRadius: 8, padding: 8, gap: 4, borderStartWidth: 4, borderStartColor: C.line },
  wkTitle: { fontSize: 14, color: C.ink, fontWeight: '500', writingDirection: 'rtl', ...TXT },
  wkAdd: { minHeight: 36, borderRadius: 8, borderWidth: 1.5, borderColor: C.line, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginTop: 'auto' },
  wkAddTxt: { fontSize: 20, color: C.mut },
  wkNav: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  wkNavTxt: { fontSize: 15, color: C.pink, fontWeight: '500' },
  viewSw: { flexDirection: ROW, alignSelf: 'flex-start', backgroundColor: C.card, borderRadius: 10, padding: 3, marginTop: 16 },
  viewSwItem: { paddingHorizontal: 14, minHeight: 36, borderRadius: 8, justifyContent: 'center' },
  viewSwOn: { backgroundColor: C.bg },
  viewSwTxt: { fontSize: 14, color: C.mut, fontWeight: '500' },
  viewSwTxtOn: { color: C.ink },
  // סטטיסטיקה
  stBox: { backgroundColor: C.card, borderRadius: 14, padding: 14 },
  stHuge: { fontFamily: F.marker, fontSize: 72, lineHeight: 76, color: C.ink, writingDirection: 'rtl', ...TXT },
  stBig: { fontFamily: F.marker, fontSize: 44, lineHeight: 50, color: C.ink },
  stTrack: { height: 12, borderRadius: 6, backgroundColor: C.line, overflow: 'hidden', marginTop: 10, flexDirection: ROW },
  stFill: { height: 12, borderRadius: 6, flexDirection: ROW },
  stBars: { flexDirection: ROW, justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12, marginBottom: 6 },
  stBarCol: { alignItems: 'center', flex: 1, gap: 4 },
  stBarBg: { width: 22, justifyContent: 'flex-end' },
  stBarNum: { fontSize: 12, color: C.ink, fontWeight: '500' },
  stBarLbl: { fontFamily: F.marker, fontSize: 24, lineHeight: 28, color: C.pink },
  trash: { width: 34, height: 44, alignItems: 'center', justifyContent: 'center', marginStart: -4 },
  trashTxt: { fontSize: 18, opacity: 0.5 },
  // ספירה לאחור
  dlCard: { minWidth: 120, flexGrow: 1, flexBasis: 140, backgroundColor: C.bg, borderRadius: 12, borderWidth: 2.5, borderColor: C.pink, padding: 10, transform: [{ rotate: '0.6deg' }] },
  dlAdd: { minWidth: 56, flexGrow: 0, flexBasis: 56, alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', borderColor: C.line, transform: [] },
  dlTitle: { fontSize: 14, color: C.ink, fontWeight: '500', writingDirection: 'rtl', ...TXT },
  dlNum: { fontFamily: F.marker, fontSize: 46, lineHeight: 50, color: C.pink },
  dlEmpty: { marginTop: 14, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: C.pink, padding: 12, alignItems: 'center' },
  dlEmptyTxt: { fontSize: 15, color: C.pink, fontWeight: '500' },
  lateBanner: { marginTop: 14, backgroundColor: C.lateBg, borderRadius: 12, padding: 12, gap: 8 },
  lateTxt: { fontSize: 15, color: C.dark ? C.ink : C.late, fontWeight: '700', writingDirection: 'rtl', ...TXT },
  miniBtn: { minHeight: 38, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: C.bg },
  miniBtnTxt: { fontSize: 14, color: C.ink, fontWeight: '500' },
  rowActs: { flexDirection: ROW, gap: 14, marginTop: 3 },
  catBar: { width: 4, alignSelf: 'stretch', borderRadius: 2, marginVertical: -4 },
  catLbl: { fontSize: 12, marginTop: 2, writingDirection: 'rtl', ...TXT },
  note: { fontSize: 14, color: C.mut, marginTop: 2, writingDirection: 'rtl', ...TXT },
  addNote: { fontSize: 13, color: C.mut, marginTop: 3, writingDirection: 'rtl', ...TXT },
  late: { color: C.late, fontSize: 12, fontWeight: '700', marginTop: 3, writingDirection: 'rtl', ...TXT },
  check: { width: 38, height: 38, borderRadius: 19, borderWidth: 2.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: C.pink, borderColor: C.pink },
  checkLate: { borderColor: C.late },
  checkTxt: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: -1 },
  checkLbl: { fontSize: 11, color: C.mut, marginTop: 3, textAlign: 'center' },

  empty: { alignItems: 'center', paddingVertical: 48, gap: 6 },
  footer: { paddingVertical: 28, gap: 2 },
  morningBox: { backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 6 },

  // חלונות
  overlay: { flex: 1, backgroundColor: C.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.paper, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  label: { fontSize: 14, color: C.mut, marginBottom: 4, writingDirection: 'rtl', ...TXT },
  input: { borderWidth: 2, borderColor: C.line, borderRadius: 10, backgroundColor: C.bg, paddingHorizontal: 12, minHeight: 48, justifyContent: 'center', fontSize: 16, color: C.ink, writingDirection: 'rtl', ...TXT },
  inputText: { fontSize: 16, color: C.ink, writingDirection: 'rtl', ...TXT },
  fieldRow: { flexDirection: ROW, alignItems: 'center', gap: 6 },

  toast: { position: 'absolute', left: 16, right: 16, bottom: 20, backgroundColor: C.dark ? '#2e3566' : C.ink, borderRadius: 14, padding: 14, flexDirection: ROW, alignItems: 'center', gap: 10, maxWidth: 520, alignSelf: 'center' },
  toastTxt: { color: '#fff', fontSize: 15, flex: 1, writingDirection: 'rtl', ...TXT },
  busy: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(31,35,71,0.35)', alignItems: 'center', justifyContent: 'center' },
  busyText: { fontFamily: F.marker, fontSize: 34, lineHeight: 40, color: C.onMark },
  busyCard: { backgroundColor: C.yellow, borderRadius: 6, padding: 28, alignItems: 'center', gap: 8, minWidth: 230, transform: [{ rotate: '-1.5deg' }],
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, elevation: 8 },
};

// גופנים מותאמים לא עובדים עם fontWeight באנדרואיד — בוחרים קובץ גופן לפי המשקל
for (const st of Object.values(raw)) {
  if (st.fontSize && !st.fontFamily) {
    const w = String(st.fontWeight || '400');
    st.fontFamily = w === '700' || w === 'bold' || w === '600' ? F.bold : w === '500' ? F.medium : F.regular;
    delete st.fontWeight;
  }
}
return StyleSheet.create(raw);
}

const THEMES = { light: { C: LIGHT, S: build(LIGHT) }, dark: { C: DARK, S: build(DARK) } };

// עיצוב לפי מצב הטלפון (בהיר / לילה)
export function useTheme() {
  return useColorScheme() === 'dark' ? THEMES.dark : THEMES.light;
}
