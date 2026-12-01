import { useRef } from 'react';
import { Animated, I18nManager, PanResponder, StyleSheet, Text, View } from 'react-native';
import { useTheme } from './styles';

const THRESHOLD = 90;
// מיקום פיזי (שמאל/ימין במסך) בלי קשר למצב RTL
const PHYS_LEFT = I18nManager.isRTL ? 'row-reverse' : 'row';
const PHYS_RIGHT = I18nManager.isRTL ? 'row' : 'row-reverse';

// שורה שאפשר להחליק: ימינה → בוצע/לא בוצע, שמאלה → מחיקה.
// כתוב בלי ספריות חיצוניות (PanResponder של React Native).
// זמן ההחלקה האחרונה — כדי שלחיצה שמסיימת החלקה לא תפתח את המשימה
export let lastSwipeAt = 0;
export const justSwiped = () => Date.now() - lastSwipeAt < 500;

export default function SwipeRow({ children, done, onDone, onDelete }) {
  const { C, S } = useTheme();
  const x = useRef(new Animated.Value(0)).current;
  const cb = useRef({ onDone, onDelete });
  cb.current = { onDone, onDelete };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => { lastSwipeAt = Date.now(); },
      onPanResponderMove: (_, g) => (lastSwipeAt = Date.now()) && x.setValue(Math.max(-160, Math.min(160, g.dx))),
      onPanResponderRelease: (_, g) => {
        if (g.dx > THRESHOLD) {
          Animated.timing(x, { toValue: 0, duration: 180, useNativeDriver: true }).start();
          cb.current.onDone();
        } else if (g.dx < -THRESHOLD) {
          Animated.timing(x, { toValue: -500, duration: 180, useNativeDriver: true }).start(() => {
            cb.current.onDelete();
            x.setValue(0);
          });
        } else {
          Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
        }
      },
      onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
    })
  ).current;

  const doneOpacity = x.interpolate({ inputRange: [0, 40, THRESHOLD], outputRange: [0, 0.6, 1], extrapolate: 'clamp' });
  const delOpacity = x.interpolate({ inputRange: [-THRESHOLD, -40, 0], outputRange: [1, 0.6, 0], extrapolate: 'clamp' });

  return (
    <View>
      {/* מה שמתגלה מתחת לשורה בזמן ההחלקה */}
      <Animated.View style={[st.layer, { backgroundColor: C.pink, flexDirection: PHYS_LEFT, opacity: doneOpacity }]}>
        <Text style={st.lbl}>{done ? '↺ לא בוצע' : '✓ בוצע'}</Text>
      </Animated.View>
      <Animated.View style={[st.layer, { backgroundColor: C.late, flexDirection: PHYS_RIGHT, opacity: delOpacity }]}>
        <Text style={st.lbl}>🗑 מחק</Text>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }], backgroundColor: C.paper }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, top: 4, bottom: 4, borderRadius: 10, alignItems: 'center', paddingHorizontal: 18 },
  lbl: { color: '#fff', fontSize: 16, fontFamily: 'Rubik_700Bold' },
});
