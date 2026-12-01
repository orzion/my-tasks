import { useEffect, useRef } from 'react';
import { I18nManager, Pressable, ScrollView, Text, View } from 'react-native';
import { DAY_NAMES, dateKey, dueDate } from './dates';
import { catColor, useTheme } from './styles';

const LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
const COL_W = 150;

// תצוגת שבוע כמו הדף על הקיר: 7 עמודות, א׳ מימין
export default function WeekBoard({ tasks, offset, setOffset, now, onOpen, onToggle, onAdd, onDelete }) {
  const { C, S } = useTheme();
  const scroller = useRef(null);
  const todayKey = dateKey(now);

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay() + offset * 7);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const k = dateKey(d);
    const list = tasks.filter((t) => t.d === k).sort((a, b) => (a.tm || '99').localeCompare(b.tm || '99'));
    return { k, i, d, list };
  });
  const end = days[6].d;
  const undated = tasks.filter((t) => !t.d && !t.done);

  // גוללים כך שהיום (או יום א׳ בשבוע אחר) יהיה במרכז המסך
  const xs = useRef({});
  const viewW = useRef(0);
  const target = offset === 0 ? now.getDay() : 0;
  const center = () => {
    const x = xs.current[target];
    if (x == null || !viewW.current) return;
    scroller.current?.scrollTo({ x: Math.max(0, x - (viewW.current - COL_W) / 2), animated: false });
  };
  useEffect(() => { xs.current = {}; }, [offset]);

  const title = offset === 0 ? 'השבוע' : offset === 1 ? 'שבוע הבא' : offset === -1 ? 'שבוע שעבר' : '';

  const card = (t) => {
    const late = !t.done && dueDate(t) && dueDate(t) < now;
    const col = catColor(t.cat);
    return (
      <Pressable key={t.id} onPress={() => onOpen(t)} style={[S.wkCard, col && { borderStartColor: col }, t.done && { opacity: 0.55 }]}>
        <View style={[S.row, { justifyContent: 'space-between', gap: 6 }]}>
          {t.tm ? (
            <View style={[S.timeMark, late && S.timeMarkLate, t.done && { backgroundColor: 'transparent' }, { paddingHorizontal: 4 }]}>
              <Text style={[S.timeTxt, { fontSize: 13 }, t.done && { color: C.mut }]}>{t.tm}</Text>
            </View>
          ) : <Text style={[S.small, { fontSize: 11 }]}>כל היום</Text>}
          <Pressable onPress={() => onDelete(t)} hitSlop={8} accessibilityLabel={`מחק את ${t.t}`} style={{ marginStart: 'auto', paddingHorizontal: 2 }}>
            <Text style={{ fontSize: 14, opacity: 0.55 }}>🗑</Text>
          </Pressable>
          <Pressable onPress={() => onToggle(t)} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: !!t.done }}>
            <View style={[S.check, { width: 24, height: 24, borderRadius: 12, borderWidth: 2 }, t.done && S.checkDone, late && S.checkLate]}>
              {t.done ? <Text style={[S.checkTxt, { fontSize: 13 }]}>✓</Text> : null}
            </View>
          </Pressable>
        </View>
        <Text style={[S.wkTitle, t.done && { color: C.mut, textDecorationLine: 'line-through' }]} numberOfLines={3}>{t.t}</Text>
        {t.sub && t.sub.length ? <Text style={[S.subCount, { fontSize: 11 }]}>{t.sub.filter((x) => x.done).length}/{t.sub.length} שלבים</Text> : null}
      </Pressable>
    );
  };

  return (
    <View style={{ marginTop: 14 }}>
      <View style={[S.row, { justifyContent: 'space-between' }]}>
        <Pressable onPress={() => setOffset(offset - 1)} hitSlop={10} style={S.wkNav}><Text style={S.wkNavTxt}>→ קודם</Text></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={S.secTitle}>{title || `${start.getDate()}.${start.getMonth() + 1}`}</Text>
          <Text style={S.small}>{`${start.getDate()}.${start.getMonth() + 1} עד ${end.getDate()}.${end.getMonth() + 1}`}</Text>
        </View>
        <Pressable onPress={() => setOffset(offset + 1)} hitSlop={10} style={S.wkNav}><Text style={S.wkNavTxt}>הבא ←</Text></Pressable>
      </View>
      {offset !== 0 ? (
        <Pressable onPress={() => setOffset(0)} style={{ alignSelf: 'center' }}><Text style={S.link}>חזרה לשבוע הזה</Text></Pressable>
      ) : null}

      <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false}
        onLayout={(e) => { viewW.current = e.nativeEvent.layout.width; center(); }}
        contentContainerStyle={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse', gap: 8, paddingVertical: 12 }}>
        {days.map((day) => {
          const isToday = day.k === todayKey;
          return (
            <View key={day.k} style={[S.wkCol, { width: COL_W }, isToday && S.wkColToday]}
              onLayout={(e) => { xs.current[day.i] = e.nativeEvent.layout.x; if (day.i === target) center(); }}>
              <View style={{ alignItems: 'center', marginBottom: 6 }}>
                <View style={[S.dayLetter, isToday && S.dayToday]}><Text style={S.dayLetterTxt}>{LETTERS[day.i]}</Text></View>
                <Text style={S.small}>{isToday ? 'היום · ' : ''}{day.d.getDate()}.{day.d.getMonth() + 1}</Text>
              </View>
              {day.list.length ? day.list.map(card) : <Text style={[S.small, { textAlign: 'center', paddingVertical: 10 }]}>פנוי ✨</Text>}
              <Pressable onPress={() => onAdd(day.k)} style={S.wkAdd} accessibilityLabel={`משימה חדשה ביום ${DAY_NAMES[day.i]}`}>
                <Text style={S.wkAddTxt}>＋</Text>
              </Pressable>
            </View>
          );
        })}
        {undated.length ? (
          <View style={[S.wkCol, { width: COL_W }]}>
            <View style={{ alignItems: 'center', marginBottom: 6 }}>
              <View style={S.dayLetter}><Text style={S.dayLetterTxt}>✎</Text></View>
              <Text style={S.small}>בלי תאריך</Text>
            </View>
            {undated.map(card)}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
