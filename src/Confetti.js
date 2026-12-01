import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions } from 'react-native';

const COLORS = ['#e0397b', '#ffe14d', '#3b6fd8', '#1f9d6b', '#f08a24', '#8b5cf6'];

// קונפטי שנופל מלמעלה — כשמסיימים את כל המשימות של היום
export default function Confetti({ onDone }) {
  const { width, height } = useWindowDimensions();
  const t = useRef(new Animated.Value(0)).current;
  const pieces = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        x: Math.random() * width,
        drift: (Math.random() - 0.5) * 140,
        delay: Math.random() * 0.35,
        size: 7 + Math.random() * 7,
        long: Math.random() > 0.5,
        spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540),
        color: COLORS[i % COLORS.length],
      })),
    [width]
  );

  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }).start(() => onDone && onDone());
  }, [t, onDone]);

  return (
    <Animated.View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => {
        const local = t.interpolate({ inputRange: [p.delay, 1], outputRange: [0, 1], extrapolate: 'clamp' });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: p.x,
              top: -30,
              width: p.size,
              height: p.long ? p.size * 2 : p.size,
              borderRadius: p.long ? 2 : p.size / 2,
              backgroundColor: p.color,
              opacity: local.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: local.interpolate({ inputRange: [0, 1], outputRange: [0, height + 60] }) },
                { translateX: local.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, p.drift, p.drift * 0.4] }) },
                { rotate: local.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
              ],
            }}
          />
        );
      })}
    </Animated.View>
  );
}
