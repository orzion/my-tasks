import { createElement } from 'react';
import { View } from 'react-native';
import { S } from './styles';

// במחשב: שדה תאריך/שעה רגיל של הדפדפן
export default function DateTimeField({ mode, value, onChange }) {
  return (
    <View style={S.fieldRow}>
      {createElement('input', {
        type: mode === 'date' ? 'date' : 'time',
        value: value || '',
        onChange: (e) => onChange(e.target.value),
        style: {
          flex: 1, fontSize: 16, padding: 10, borderRadius: 10, border: '1.5px solid #e7e7ec',
          background: '#f5f5f7', fontFamily: 'inherit', minHeight: 44, boxSizing: 'border-box',
        },
      })}
    </View>
  );
}
