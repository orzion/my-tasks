import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useTheme } from './styles';

// ציור קטן למסך ריק: פתק צהוב מודבק, ✓ בטוש ורוד, כוס קפה וניצוצות
// kind = 'clear' (אין משימות פתוחות) | 'none' (עוד לא סימנת) | 'day' (יום פנוי)
export default function EmptyArt({ kind = 'clear' }) {
  const { C } = useTheme();
  const star = (x, y, r, color) => (
    <Path d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`} fill={color} />
  );
  return (
    <Svg width={240} height={180} viewBox="0 0 240 180">
      {/* צל ופתק */}
      <G transform="rotate(-7 110 92)">
        <Rect x="58" y="34" width="112" height="112" rx="5" fill="#000" opacity={C.dark ? 0.35 : 0.12} transform="translate(4 7)" />
        <Rect x="58" y="34" width="112" height="112" rx="5" fill={C.yellow} />
        {[64, 84, 104, 124].map((y) => (
          <Path key={y} d={`M70 ${y} H158`} stroke="#e6c428" strokeWidth="2" strokeLinecap="round" />
        ))}
        <Rect x="90" y="26" width="48" height="16" fill="#fff" opacity={0.55} transform="rotate(4 114 34)" />
        {kind === 'none' ? (
          <Circle cx="114" cy="92" r="24" stroke={C.onMark} strokeWidth="5" fill="none" strokeDasharray="10 7" />
        ) : (
          <Path d="M86 92 L106 112 L144 70" stroke={C.pink} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        )}
      </G>
      {/* כוס קפה */}
      <G>
        <Path d="M184 128 h34 l-4 34 a6 6 0 0 1 -6 5 h-14 a6 6 0 0 1 -6 -5 z" fill={C.bg} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
        <Path d="M217 136 q12 2 9 13 q-3 8 -12 6" fill="none" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
        <Path d="M193 118 q-5 -7 0 -13 q5 -6 0 -13" fill="none" stroke={C.mut} strokeWidth="2.5" strokeLinecap="round" />
        <Path d="M205 118 q-5 -7 0 -13 q5 -6 0 -13" fill="none" stroke={C.mut} strokeWidth="2.5" strokeLinecap="round" />
      </G>
      {/* עיפרון */}
      <G transform="rotate(35 36 140)">
        <Rect x="10" y="134" width="56" height="12" rx="2" fill={C.pink} />
        <Path d="M66 134 l14 6 l-14 6 z" fill="#f3d3a6" />
        <Path d="M76 138.3 l4 1.7 l-4 1.7 z" fill={C.ink} />
        <Rect x="6" y="134" width="6" height="12" rx="2" fill={C.mut} />
      </G>
      {kind !== 'none' ? (
        <>
          {star(36, 40, 9, C.pink)}
          {star(200, 34, 7, C.yellow)}
          {star(186, 70, 5, C.pink)}
          {star(22, 92, 5, C.yellow)}
        </>
      ) : null}
    </Svg>
  );
}
