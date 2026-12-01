import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, I18nManager, Platform, Text, View } from 'react-native';

// כותרת משימה: כשמסמנים "בוצע", קו טוש ורוד נמתח עליה מימין לשמאל, שורה אחרי שורה
export default function DoneTitle({ text, done, style, doneStyle, color }) {
  const [lines, setLines] = useState(null);
  const prog = useRef(new Animated.Value(done ? 1 : 0)).current;
  const prev = useRef(done);

  useEffect(() => {
    if (prev.current === done) return;
    prev.current = done;
    Animated.timing(prog, {
      toValue: done ? 1 : 0,
      duration: done ? 420 : 180,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [done, prog]);

  // בדפדפן אין מדידת שורות — קו רגיל
  if (Platform.OS === 'web') {
    return <Text style={[style, done && doneStyle, done && { textDecorationLine: 'line-through', textDecorationColor: color }]}>{text}</Text>;
  }

  const anchor = I18nManager.isRTL ? { start: 0 } : { end: 0 }; // הצד הימני במסך
  return (
    <View style={{ alignSelf: I18nManager.isRTL ? 'flex-start' : 'flex-end', maxWidth: '100%' }}>
      <Text style={[style, done && doneStyle]} onTextLayout={(e) => setLines(e.nativeEvent.lines)}>{text}</Text>
      {lines
        ? lines.map((l, i) => {
            const n = lines.length;
            const width = prog.interpolate({ inputRange: [i / n, (i + 1) / n], outputRange: [0, l.width + 4], extrapolate: 'clamp' });
            return (
              <Animated.View
                key={i}
                pointerEvents="none"
                style={{ position: 'absolute', ...anchor, top: l.y + l.height * 0.5 - 1.5, height: 3, borderRadius: 2, backgroundColor: color, width }}
              />
            );
          })
        : null}
    </View>
  );
}
