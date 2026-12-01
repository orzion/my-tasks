import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import DateTimeField from './DateTimeField';
import { dateKey, isValidDate, isValidTime } from './dates';
import { C, S } from './styles';

const REMINDERS = [
  [0, 'בזמן'], [10, '10 דק׳ לפני'], [30, 'חצי שעה'], [60, 'שעה לפני'], [1440, 'יום לפני'], [-1, 'בלי'],
];

// חלון הוספה / עריכה של משימה
export default function TaskSheet({ task, visible, onClose, onSave, onDelete }) {
  const [t, setT] = useState('');
  const [d, setD] = useState('');
  const [tm, setTm] = useState('');
  const [rem, setRem] = useState(10);
  const [n, setN] = useState('');
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!visible) return;
    setT(task?.t || ''); setD(task ? task.d : dateKey(new Date())); setTm(task?.tm || '');
    setRem(task?.rem ?? 10); setN(task?.n || ''); setSure(false); setErr('');
  }, [visible, task]);

  const save = () => {
    if (!t.trim()) { setErr('כתוב מה צריך לעשות'); return; }
    if (d && !isValidDate(d)) { setErr('התאריך לא תקין'); return; }
    if (tm && !isValidTime(tm)) { setErr('השעה לא תקינה'); return; }
    onSave({ t: t.trim(), d, tm, rem, n: n.trim() });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={S.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={S.overlay} onPress={onClose}>
          <Pressable style={S.sheet} onPress={() => {}}>
            <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
              <Text style={S.h3}>{task ? 'עריכת משימה' : 'משימה חדשה'}</Text>
              <View>
                <Text style={S.label}>מה צריך לעשות</Text>
                <TextInput style={S.input} value={t} onChangeText={setT} maxLength={200} autoFocus={!task} />
              </View>
              <View style={[S.row, S.gap8]}>
                <View style={S.grow}><Text style={S.label}>יום</Text><DateTimeField mode="date" value={d} onChange={setD} /></View>
                <View style={S.grow}><Text style={S.label}>שעה</Text><DateTimeField mode="time" value={tm} onChange={setTm} /></View>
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
                <TextInput style={[S.input, { minHeight: 70, paddingTop: 10, textAlignVertical: 'top' }]} value={n} onChangeText={setN} multiline maxLength={1000} />
              </View>
              {err ? <Text style={[S.small, { color: C.acc }]}>{err}</Text> : null}
              <View style={[S.row, S.gap8]}>
                <Pressable style={[S.btn, S.pri]} onPress={save}><Text style={S.priTxt}>שמור</Text></Pressable>
                <Pressable style={[S.btn, S.ghost]} onPress={onClose}><Text style={S.ghostTxt}>ביטול</Text></Pressable>
                <View style={S.grow} />
                {task ? (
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
