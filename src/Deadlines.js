import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import DateTimeField from './DateTimeField';
import { dateKey, isValidDate, parseDate } from './dates';
import { useTheme } from './styles';

const daysLeft = (d) => {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((parseDate(d) - t) / 864e5);
};

// ספירה לאחור בראש המסך: "פרויקט גמר — עוד 42 ימים"
export function DeadlineCards({ deadlines, onOpen, onAdd }) {
  const { C, S } = useTheme();
  if (!deadlines.length) {
    return (
      <Pressable style={S.dlEmpty} onPress={() => onAdd({ t: 'פרויקט גמר', d: '' })}>
        <Text style={S.dlEmptyTxt}>⏳ הוסף ספירה לאחור לפרויקט הגמר</Text>
      </Pressable>
    );
  }
  return (
    <View style={[S.row, { flexWrap: 'wrap', gap: 8, marginTop: 14 }]}>
      {deadlines.map((x) => {
        const n = x.d ? daysLeft(x.d) : null;
        const urgent = n != null && n >= 0 && n <= 7;
        const dt = x.d ? parseDate(x.d) : null;
        return (
          <Pressable key={x.id} style={[S.dlCard, urgent && { borderColor: C.late }]} onPress={() => onOpen(x)}>
            <Text style={S.dlTitle} numberOfLines={1}>⏳ {x.t}</Text>
            <View style={[S.row, { gap: 6, alignItems: 'baseline' }]}>
              <Text style={[S.dlNum, urgent && { color: C.late }]}>
                {n == null ? '?' : n > 0 ? n : n === 0 ? 'היום!' : Math.abs(n)}
              </Text>
              <Text style={S.small}>
                {n == null ? 'בחר תאריך' : n > 1 ? 'ימים' : n === 1 ? 'יום (מחר!)' : n === 0 ? '' : 'ימים שעברו'}
              </Text>
            </View>
            {dt ? <Text style={S.small}>{dt.getDate()}.{dt.getMonth() + 1}.{dt.getFullYear()}{n > 13 ? ` · ${Math.floor(n / 7)} שבועות` : ''}</Text> : null}
          </Pressable>
        );
      })}
      <Pressable style={[S.dlCard, S.dlAdd]} onPress={() => onAdd({ t: '', d: '' })} accessibilityLabel="ספירה לאחור חדשה">
        <Text style={[S.dlNum, { color: C.mut }]}>＋</Text>
      </Pressable>
    </View>
  );
}

// חלון עריכה של ספירה לאחור
export function DeadlineSheet({ item, onClose, onSave, onDelete }) {
  const { C, S } = useTheme();
  const [t, setT] = useState('');
  const [d, setD] = useState('');
  const [err, setErr] = useState('');
  const [sure, setSure] = useState(false);
  useEffect(() => { if (item) { setT(item.t || ''); setD(item.d || ''); setErr(''); setSure(false); } }, [item]);
  if (!item) return null;
  const save = () => {
    if (!t.trim()) return setErr('כתוב שם, למשל "פרויקט גמר"');
    if (!isValidDate(d)) return setErr('בחר תאריך');
    onSave({ t: t.trim(), d });
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={S.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={S.overlay} onPress={onClose}>
          <Pressable style={S.sheet} onPress={() => {}}>
            <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
              <Text style={S.h3}>{item.id ? 'ספירה לאחור' : 'ספירה לאחור חדשה'}</Text>
              <View>
                <Text style={S.label}>למה סופרים?</Text>
                <TextInput style={S.input} value={t} onChangeText={setT} maxLength={60} placeholder="פרויקט גמר / מבחן / הגשה" placeholderTextColor={C.mut} />
              </View>
              <View>
                <Text style={S.label}>תאריך</Text>
                <DateTimeField mode="date" value={d || (item.id ? '' : '')} onChange={setD} />
              </View>
              {err ? <Text style={[S.small, { color: C.late }]}>{err}</Text> : null}
              <View style={[S.row, S.gap8]}>
                <Pressable style={[S.btn, S.pri]} onPress={save}><Text style={S.priTxt}>שמור</Text></Pressable>
                <Pressable style={[S.btn, S.ghost]} onPress={onClose}><Text style={S.ghostTxt}>ביטול</Text></Pressable>
                <View style={S.grow} />
                {item.id ? (
                  <Pressable style={S.btn} onPress={() => (sure ? onDelete() : setSure(true))}>
                    <Text style={[S.ghostTxt, { color: C.late }]}>{sure ? 'בטוח? לחץ שוב' : 'מחק'}</Text>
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
export { daysLeft, dateKey };
