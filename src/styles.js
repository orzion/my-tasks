import { I18nManager, StyleSheet } from 'react-native';

// עברית מימין לשמאל: אם המערכת כבר במצב RTL — "row" זורם מימין; אחרת הופכים ידנית
const RTL = I18nManager.isRTL;
export const ROW = RTL ? 'row' : 'row-reverse';
const TXT = RTL ? {} : { textAlign: 'right' };

export const C = {
  bg: '#ffffff', ink: '#17191f', mut: '#6b6f78', line: '#e7e7ec', card: '#f5f5f7',
  acc: '#e5482d', accBg: '#fdecea', ok: '#1f8a4c', okBg: '#eef8f1', hi: '#ffe066', page: '#f3f3f6',
};

export const S = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.page },
  wrap: { flex: 1, width: '100%', maxWidth: 820, alignSelf: 'center' },
  pad: { paddingHorizontal: 16 },
  h1: { fontSize: 34, fontWeight: '700', color: C.ink, writingDirection: 'rtl', ...TXT },
  sub: { fontSize: 15, color: C.mut, marginTop: 2, writingDirection: 'rtl', ...TXT },
  txt: { color: C.ink, fontSize: 16, writingDirection: 'rtl', ...TXT },
  muted: { color: C.mut },
  small: { fontSize: 13, color: C.mut, writingDirection: 'rtl', ...TXT },
  row: { flexDirection: ROW, alignItems: 'center' },
  gap8: { gap: 8 },
  grow: { flex: 1 },

  btn: { minHeight: 46, borderRadius: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  pri: { backgroundColor: C.acc },
  priTxt: { color: '#fff', fontSize: 16, fontWeight: '600' },
  ghost: { borderWidth: 1.5, borderColor: C.line },
  ghostTxt: { color: C.ink, fontSize: 16, fontWeight: '500' },
  link: { color: C.acc, fontSize: 15, paddingHorizontal: 8, paddingVertical: 10 },

  chip: { borderWidth: 1.5, borderColor: C.line, borderRadius: 99, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipTxt: { fontSize: 15, color: C.ink },
  chipTxtOn: { color: '#fff' },

  // טבלה
  thead: { flexDirection: ROW, borderBottomWidth: 2, borderBottomColor: C.ink, paddingVertical: 8, marginTop: 12 },
  th: { fontSize: 13, color: C.mut, fontWeight: '500', writingDirection: 'rtl', ...TXT },
  tr: { flexDirection: ROW, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 10, gap: 8 },
  trDone: { backgroundColor: C.okBg },
  cStatus: { width: 92 },
  cTask: { flex: 1 },
  cDay: { width: 74 },
  cTime: { width: 54 },
  ti: { fontSize: 16, fontWeight: '500', color: C.ink, writingDirection: 'rtl', ...TXT },
  tiDone: { textDecorationLine: 'line-through', color: C.mut },
  late: { color: C.acc, fontSize: 12, fontWeight: '600', writingDirection: 'rtl', ...TXT },
  time: { fontSize: 17, fontWeight: '600', color: C.ink, fontVariant: ['tabular-nums'], ...TXT },

  st: { borderRadius: 99, borderWidth: 1.5, borderColor: C.mut, paddingHorizontal: 8, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  stDone: { backgroundColor: C.ok, borderColor: C.ok },
  stLate: { borderColor: C.acc },
  stTxt: { fontSize: 13, fontWeight: '600', color: C.mut },

  empty: { alignItems: 'center', paddingVertical: 48, gap: 6 },

  // חלונות
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 20, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  h3: { fontSize: 22, fontWeight: '700', color: C.ink, writingDirection: 'rtl', ...TXT },
  label: { fontSize: 14, color: C.mut, marginBottom: 4, writingDirection: 'rtl', ...TXT },
  input: { borderWidth: 1.5, borderColor: C.line, borderRadius: 10, backgroundColor: C.card, paddingHorizontal: 12, minHeight: 46, justifyContent: 'center', fontSize: 16, color: C.ink, writingDirection: 'rtl', ...TXT },
  inputText: { fontSize: 16, color: C.ink, writingDirection: 'rtl', ...TXT },
  fieldRow: { flexDirection: ROW, alignItems: 'center', gap: 6 },

  toast: { position: 'absolute', left: 16, right: 16, bottom: 20, backgroundColor: C.ink, borderRadius: 14, padding: 14, flexDirection: ROW, alignItems: 'center', gap: 10, maxWidth: 520, alignSelf: 'center' },
  toastTxt: { color: '#fff', fontSize: 15, flex: 1, writingDirection: 'rtl', ...TXT },
  busy: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20,20,30,0.35)', alignItems: 'center', justifyContent: 'center', gap: 12 },
  // ===== עיצוב מסך ראשי =====
  card: { backgroundColor: C.bg, borderRadius: 16, padding: 14 },
  progressTrack: { height: 8, borderRadius: 99, backgroundColor: C.line, overflow: 'hidden', marginTop: 10 },
  progressFill: { height: 8, borderRadius: 99, backgroundColor: C.ok },
  iconBtn: { width: 54, minHeight: 54, borderRadius: 14, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: C.line },
  iconBtnTxt: { fontSize: 22, color: C.ink },
  bigBtn: { flex: 1, minHeight: 54, borderRadius: 14, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center', flexDirection: ROW, gap: 8 },
  seg: { flexDirection: ROW, backgroundColor: '#e6e6eb', borderRadius: 12, padding: 3 },
  segItem: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.bg, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segTxt: { fontSize: 15, color: C.mut, fontWeight: '500' },
  segTxtOn: { color: C.ink, fontWeight: '700' },
  secHead: { flexDirection: ROW, alignItems: 'baseline', gap: 8, paddingTop: 18, paddingBottom: 8 },
  secTitle: { fontSize: 18, fontWeight: '700', color: C.ink, writingDirection: 'rtl', ...TXT },
  taskCard: { backgroundColor: C.bg, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 12, marginBottom: 8, flexDirection: ROW, alignItems: 'center', gap: 12, borderStartWidth: 4, borderStartColor: 'transparent' },
  taskLate: { borderStartColor: C.acc },
  taskDone: { opacity: 0.55 },
  timeBox: { width: 54, alignItems: 'center' },
  timeTxt: { fontSize: 18, fontWeight: '700', color: C.ink, fontVariant: ['tabular-nums'] },
  allDay: { fontSize: 12, color: C.mut, textAlign: 'center' },
  pill: { borderRadius: 99, paddingHorizontal: 12, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: C.line, backgroundColor: C.bg },
  pillDone: { backgroundColor: C.ok, borderColor: C.ok },
  pillLate: { borderColor: C.acc, backgroundColor: C.accBg },
  pillTxt: { fontSize: 13, fontWeight: '600', color: C.mut },
  addNote: { fontSize: 13, color: C.acc, marginTop: 2, writingDirection: 'rtl', ...TXT },
  busyCard: { backgroundColor: C.bg, borderRadius: 18, padding: 28, alignItems: 'center', gap: 10, minWidth: 220, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 20, elevation: 6 },
});
