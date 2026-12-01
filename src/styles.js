import { I18nManager, StyleSheet } from 'react-native';

// עברית מימין לשמאל: אם המערכת כבר במצב RTL — "row" זורם מימין; אחרת הופכים ידנית
const RTL = I18nManager.isRTL;
export const ROW = RTL ? 'row' : 'row-reverse';
const TXT = RTL ? {} : { textAlign: 'right' };

export const C = {
  bg: '#ffffff', ink: '#17191f', mut: '#6b6f78', line: '#e7e7ec', card: '#f5f5f7',
  acc: '#e5482d', ok: '#1f8a4c', okBg: '#eef8f1', hi: '#ffe066',
};

export const S = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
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
  busy: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center', gap: 12 },
});
