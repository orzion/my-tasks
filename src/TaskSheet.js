import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import DateTimeField from './DateTimeField';
import { REPEATS, dateKey, isValidDate, isValidTime } from './dates';
import { CATS, useTheme } from './styles';

const REMINDERS = [
  [0, 'בזמן'], [10, '10 דק׳ לפני'], [30, 'חצי שעה'], [60, 'שעה לפני'], [1440, 'יום לפני'], [-1, 'בלי'],
];

// חלון הוספה / עריכה של משימה
// task עם id = עריכה; בלי id = משימה חדשה (אפשר עם ערכים ממולאים מראש)
export default function TaskSheet({ task, visible, focusNotes, onClose, onSave, onDelete, onPostpone }) {
  const { C, S } = useTheme();
  const isEdit = !!task?.id;
  const [t, setT] = useState('');
  const [d, setD] = useState('');
  const [tm, setTm] = useState('');
  const [rem, setRem] = useState(10);
  const [n, setN] = useState('');
  const [rp, setRp] = useState('none');
  const [cat, setCat] = useState('');
  const [sub, setSub] = useState([]); // תת-משימות
  const [newSub, setNewSub] = useState('');
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!visible) return;
    setT(task?.t || ''); setD(task ? task.d || '' : dateKey(new Date())); setTm(task?.tm || '');
    setRem(task?.rem ?? 10); setN(task?.n || ''); setRp(task?.rep || 'none'); setCat(task?.cat || ''); setSub(task?.sub || []); setNewSub(''); setSure(false); setErr('');
  }, [visible, task]);

  const save = () => {
    if (!t.trim()) { setErr('כתוב מה צריך לעשות'); return; }
    if (d && !isValidDate(d)) { setErr('התאריך לא תקין'); return; }
    if (tm && !isValidTime(tm)) { setErr('השעה לא תקינה'); return; }
    // משימה חוזרת צריכה יום התחלה
    onSave({ t: t.trim(), d: rp !== 'none' && !d ? dateKey(new Date()) : d, tm, rem, n: n.trim(), rep: rp, cat, sub: newSub.trim() ? [...sub, { id: 's' + Date.now(), t: newSub.trim(), done: false }] : sub });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={S.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={S.overlay} onPress={onClose}>
          <Pressable style={S.sheet} onPress={() => {}}>
            <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
              <Text style={S.h3}>{isEdit ? 'עריכת משימה' : 'משימה חדשה'}</Text>
              <View>
                <Text style={S.label}>מה צריך לעשות</Text>
                <TextInput style={S.input} value={t} onChangeText={setT} maxLength={200} autoFocus={!isEdit && !focusNotes} />
              </View>
              <View style={[S.row, S.gap8]}>
                <View style={S.grow}><Text style={S.label}>יום</Text><DateTimeField mode="date" value={d} onChange={setD} /></View>
                <View style={S.grow}><Text style={S.label}>שעה</Text><DateTimeField mode="time" value={tm} onChange={setTm} /></View>
              </View>
              <View style={[S.row, S.gap8, { flexWrap: 'wrap' }]}>
                <Pressable style={[S.chip, !d && S.chipOn]} onPress={() => setD(d ? '' : dateKey(new Date()))}>
                  <Text style={[S.chipTxt, !d && S.chipTxtOn]}>בלי יום</Text>
                </Pressable>
                <Pressable style={[S.chip, !tm && S.chipOn]} onPress={() => setTm(tm ? '' : '09:00')}>
                  <Text style={[S.chipTxt, !tm && S.chipTxtOn]}>בלי שעה</Text>
                </Pressable>
              </View>
              <View>
                <Text style={S.label}>שלבים (תת-משימות)</Text>
                {sub.map((x) => (
                  <View key={x.id} style={[S.row, S.gap8, { paddingVertical: 4 }]}>
                    <Pressable onPress={() => setSub(sub.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)))} hitSlop={8}
                      style={[S.subBox, x.done && S.subBoxDone]}>
                      {x.done ? <Text style={S.subTick}>✓</Text> : null}
                    </Pressable>
                    <Text style={[S.txt, S.grow, x.done && { color: C.mut, textDecorationLine: 'line-through' }]}>{x.t}</Text>
                    <Pressable onPress={() => setSub(sub.filter((y) => y.id !== x.id))} hitSlop={10}>
                      <Text style={[S.small, { fontSize: 16 }]}>✕</Text>
                    </Pressable>
                  </View>
                ))}
                <View style={[S.row, S.gap8, { marginTop: 4 }]}>
                  <TextInput style={[S.input, S.grow]} value={newSub} onChangeText={setNewSub} placeholder="שלב חדש…" placeholderTextColor={C.mut}
                    returnKeyType="done" blurOnSubmit={false}
                    onSubmitEditing={() => { if (newSub.trim()) { setSub([...sub, { id: 's' + Date.now(), t: newSub.trim(), done: false }]); setNewSub(''); } }} />
                  <Pressable style={[S.btn, S.ghost, { minHeight: 48 }]} onPress={() => { if (newSub.trim()) { setSub([...sub, { id: 's' + Date.now(), t: newSub.trim(), done: false }]); setNewSub(''); } }}>
                    <Text style={S.ghostTxt}>הוסף</Text>
                  </Pressable>
                </View>
              </View>
              <View>
                <Text style={S.label}>סוג</Text>
                <View style={[S.row, { flexWrap: 'wrap', gap: 6 }]}>
                  <Pressable style={[S.chip, !cat && S.chipOn]} onPress={() => setCat('')}>
                    <Text style={[S.chipTxt, !cat && S.chipTxtOn]}>בלי</Text>
                  </Pressable>
                  {CATS.map(([k, l, col]) => (
                    <Pressable key={k} style={[S.chip, { borderColor: col }, cat === k && { backgroundColor: col }]} onPress={() => setCat(k)}>
                      <Text style={[S.chipTxt, { color: cat === k ? '#fff' : col }]}>● {l}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View>
                <Text style={S.label}>חוזרת?</Text>
                <View style={[S.row, { flexWrap: 'wrap', gap: 6 }]}>
                  {REPEATS.map(([v, l]) => (
                    <Pressable key={v} style={[S.chip, rp === v && S.chipOn]} onPress={() => setRp(v)}>
                      <Text style={[S.chipTxt, rp === v && S.chipTxtOn]}>{v === 'none' ? l : '🔁 ' + l}</Text>
                    </Pressable>
                  ))}
                </View>
                {rp !== 'none' ? <Text style={[S.small, { marginTop: 4 }]}>כשתסמן "בוצע", המשימה הבאה תיווצר לבד.</Text> : null}
              </View>
              <View>
                <Text style={S.label}>תזכורת</Text>
                <View style={[S.row, { flexWrap: 'wrap', gap: 6 }]}>
                  {REMINDERS.map(([v, l]) => (
                    <Pressable key={v} style={[S.chip, rem === v && S.chipOn]} onPress={() => setRem(v)}>
                      <Text style={[S.chipTxt, rem === v && S.chipTxtOn]}>{l}</Text>
                    </Pressable>
                  ))}
                </View>
                {!tm && rem >= 0 ? <Text style={[S.small, { marginTop: 4 }]}>תזכורת נשלחת רק למשימה עם שעה.</Text> : null}
              </View>
              <View>
                <Text style={S.label}>הערות</Text>
                <TextInput style={[S.input, { minHeight: 70, paddingTop: 10, textAlignVertical: 'top' }]} value={n} onChangeText={setN} multiline maxLength={1000} autoFocus={!!focusNotes} placeholder="פרטים, מה להביא, עם מי…" />
              </View>
              {err ? <Text style={[S.small, { color: C.acc }]}>{err}</Text> : null}
              <View style={[S.row, S.gap8, { flexWrap: 'wrap' }]}>
                <Pressable style={[S.btn, S.pri]} onPress={save}><Text style={S.priTxt}>שמור</Text></Pressable>
                <Pressable style={[S.btn, S.ghost]} onPress={onClose}><Text style={S.ghostTxt}>ביטול</Text></Pressable>
                {isEdit && !task.done && onPostpone ? (
                  <Pressable style={[S.btn, S.ghost]} onPress={onPostpone}><Text style={S.ghostTxt}>↷ למחר</Text></Pressable>
                ) : null}
                <View style={S.grow} />
                {isEdit ? (
                  <Pressable style={S.btn} onPress={() => (sure ? onDelete() : setSure(true))}>
                    <Text style={[S.ghostTxt, { color: C.acc }]}>{sure ? 'בטוח? לחץ שוב' : 'מחק'}</Text>
                  </Pressable>
                ) : null}
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
