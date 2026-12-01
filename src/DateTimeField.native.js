import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { dateKey, timeKey, parseDate, dayLabel } from './dates';
import { useTheme } from './styles';

// בחירת יום או שעה בטלפון (חלון הבחירה של המערכת)
export default function DateTimeField({ mode, value, onChange }) {
  const { C, S } = useTheme();
  const base = value
    ? mode === 'date'
      ? parseDate(value)
      : (() => { const d = new Date(); const [h, m] = value.split(':').map(Number); d.setHours(h, m, 0, 0); return d; })()
    : new Date();

  const label = value ? (mode === 'date' ? dayLabel(value).join(' · ') : value) : mode === 'date' ? 'בלי יום' : 'בלי שעה';
  const apply = (d) => onChange(mode === 'date' ? dateKey(d) : timeKey(d));

  if (Platform.OS === 'ios') {
    return (
      <View style={S.fieldRow}>
        <DateTimePicker value={base} mode={mode} display="compact" is24Hour locale="he-IL"
          onChange={(e, d) => d && e.type === 'set' && apply(d)} />
        {value ? <Pressable onPress={() => onChange('')}><Text style={S.link}>נקה</Text></Pressable> : null}
      </View>
    );
  }

  return (
    <View style={S.fieldRow}>
      <Pressable style={[S.input, S.grow]} accessibilityRole="button"
        onPress={() => DateTimePickerAndroid.open({ value: base, mode, is24Hour: true, onChange: (e, d) => e.type === 'set' && d && apply(d) })}>
        <Text style={[S.inputText, !value && S.muted]}>{label}</Text>
      </Pressable>
      {value ? <Pressable onPress={() => onChange('')} hitSlop={10}><Text style={S.link}>נקה</Text></Pressable> : null}
    </View>
  );
}
