import { createElement } from 'react';
import { View } from 'react-native';
import { useTheme } from './styles';

// במחשב: שדה תאריך/שעה רגיל של הדפדפן
export default function DateTimeField({ mode, value, onChange }) {
  const { C, S } = useTheme();
  return (
    <View style={S.fieldRow}>
      {createElement('input', {
        type: mode === 'date' ? 'date' : 'time',
        value: value || '',
        onChange: (e) => onChange(e.target.value),
        style: {
          flex: 1, fontSize: 16, padding: 10, borderRadius: 10, border: `2px solid ${C.line}`, color: C.ink, colorScheme: C.dark ? 'dark' : 'light',
          background: C.bg, fontFamily: 'inherit', minHeight: 44, boxSizing: 'border-box',
        },
      })}
    </View>
  );
}
