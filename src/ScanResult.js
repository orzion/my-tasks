import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { dayLabel } from './dates';
import { C, S } from './styles';

// הפופאפ שמופיע אחרי צילום דף: מה נוסף, ומה לא הצלחנו לקרוא
export default function ScanResult({ result, onClose, onAddManual }) {
  if (!result) return null;
  const { tasks, unclear } = result;
  const when = (x) => [x.d ? dayLabel(x.d)[0] : '', x.tm].filter(Boolean).join(' · ');

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[S.overlay, { justifyContent: 'center', padding: 16 }]}>
        <View style={[S.sheet, { borderRadius: 18, maxHeight: '85%' }]}>
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            <Text style={S.h3}>סיכום הצילום</Text>

            <Text style={[S.txt, { fontWeight: '700', color: C.ok }]}>
              {tasks.length ? `✓ נוספו ${tasks.length} משימות` : 'לא נוספו משימות'}
            </Text>
            {tasks.map((x, i) => (
              <View key={'t' + i} style={[S.row, S.gap8]}>
                <Text style={[S.txt, S.grow]} numberOfLines={2}>• {x.t}</Text>
                <Text style={S.small}>{when(x) || 'בלי זמן'}</Text>
              </View>
            ))}

            {unclear.length ? (
              <>
                <View style={{ height: 1, backgroundColor: C.line, marginVertical: 4 }} />
                <Text style={[S.txt, { fontWeight: '700', color: C.acc }]}>⚠️ לא הצלחתי לקרוא ({unclear.length})</Text>
                <Text style={S.small}>אלה לא נוספו לטבלה. אפשר להוסיף אותם ידנית:</Text>
                {unclear.map((x, i) => (
                  <View key={'u' + i} style={[S.row, S.gap8, { backgroundColor: C.card, borderRadius: 10, padding: 10 }]}>
                    <View style={S.grow}>
                      <Text style={S.txt}>{x.where || 'מקום לא ידוע בדף'}</Text>
                      {x.text ? <Text style={S.small}>מה שכן נקרא: „{x.text}”</Text> : null}
                    </View>
                    <Pressable style={[S.btn, S.ghost, { minHeight: 40, paddingHorizontal: 12 }]} onPress={() => onAddManual(x)}>
                      <Text style={[S.ghostTxt, { fontSize: 14 }]}>הוסף ידנית</Text>
                    </Pressable>
                  </View>
                ))}
              </>
            ) : tasks.length ? (
              <Text style={S.small}>כל מה שבדף נקרא בהצלחה.</Text>
            ) : null}

            <Pressable style={[S.btn, S.pri, { marginTop: 6 }]} onPress={onClose}>
              <Text style={S.priTxt}>סגור</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
