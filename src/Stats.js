import { Text, View } from 'react-native';
import { CATS, useTheme } from './styles';
import { DAY_NAMES, dateKey, dueDate, parseDate } from './dates';

const LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

// כל החישובים מתוך המשימות עצמן (לפי היום של כל משימה)
function compute(tasks, now) {
  const today = dateKey(now);
  const dated = tasks.filter((t) => t.d && t.d <= today);

  // השבוע (מיום א׳)
  const sun = new Date(now); sun.setHours(0, 0, 0, 0); sun.setDate(sun.getDate() - sun.getDay());
  const sunKey = dateKey(sun);
  const sat = new Date(sun); sat.setDate(sun.getDate() + 6);
  const week = tasks.filter((t) => t.d && t.d >= sunKey && t.d <= dateKey(sat));
  const weekDone = week.filter((t) => t.done).length;

  // רצף: ימים רצופים (עד היום) שבהם כל המשימות בוצעו. ימים בלי משימות לא שוברים את הרצף.
  const byDay = {};
  for (const t of dated) (byDay[t.d] = byDay[t.d] || []).push(t);
  let streak = 0;
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  const todayList = byDay[today];
  if (todayList && !todayList.every((t) => t.done)) d.setDate(d.getDate() - 1); // היום עוד לא נגמר
  for (let i = 0; i < 365; i++) {
    const k = dateKey(d);
    const list = byDay[k];
    if (list) { if (list.every((t) => t.done)) streak++; else break; }
    d.setDate(d.getDate() - 1);
    if (k < (dated.map((t) => t.d).sort()[0] || k)) break;
  }

  // לפי יום בשבוע: כמה בוצעו מכל מה שתוכנן
  const wd = Array.from({ length: 7 }, () => ({ done: 0, all: 0 }));
  for (const t of dated) { const i = parseDate(t.d).getDay(); wd[i].all++; if (t.done) wd[i].done++; }
  const bestIdx = wd.reduce((b, x, i) => (x.done > (wd[b]?.done ?? -1) ? i : b), -1);

  // 4 השבועות האחרונים
  const weeks = Array.from({ length: 4 }, (_, i) => {
    const s = new Date(sun); s.setDate(sun.getDate() - (3 - i) * 7);
    const e = new Date(s); e.setDate(s.getDate() + 6);
    const [a, b] = [dateKey(s), dateKey(e)];
    const list = tasks.filter((t) => t.d && t.d >= a && t.d <= b && t.d <= today);
    return { label: i === 3 ? 'השבוע' : `${s.getDate()}.${s.getMonth() + 1}`, done: list.filter((t) => t.done).length, all: list.length };
  });

  // לפי סוג
  const cats = CATS.map(([k, l, col]) => {
    const list = tasks.filter((t) => t.cat === k);
    return { k, l, col, done: list.filter((t) => t.done).length, all: list.length };
  }).filter((c) => c.all);

  // בזמן: מתוך מה שבוצע ויש לו שעת סימון — כמה סומנו עד סוף היום שלהן
  const timed = tasks.filter((t) => t.done && t.doneAt && t.d);
  const onTime = timed.filter((t) => { const e = parseDate(t.d); e.setHours(23, 59, 59); return t.doneAt <= e.getTime(); }).length;

  const open = tasks.filter((t) => !t.done).length;
  const late = tasks.filter((t) => !t.done && t.d && dueDate(t) < now).length;
  return { week, weekDone, streak, wd, bestIdx, weeks, cats, timed: timed.length, onTime, open, late, total: tasks.length, doneAll: tasks.filter((t) => t.done).length };
}

export default function Stats({ tasks, now }) {
  const { C, S } = useTheme();
  const s = compute(tasks, now);
  const maxWd = Math.max(1, ...s.wd.map((x) => x.all));
  const maxWk = Math.max(1, ...s.weeks.map((x) => x.all));
  const weekPct = pct(s.weekDone, s.week.length);

  const Box = ({ children, style }) => <View style={[S.stBox, style]}>{children}</View>;
  const Big = ({ n, label, color }) => (
    <Box style={{ flex: 1, alignItems: 'center' }}>
      <Text style={[S.stBig, color && { color }]}>{n}</Text>
      <Text style={[S.small, { textAlign: 'center' }]}>{label}</Text>
    </Box>
  );

  if (!s.total) {
    return <Text style={[S.sub, { textAlign: 'center', marginTop: 30 }]}>עוד אין נתונים. אחרי שתסמן כמה משימות, יופיעו כאן הסטטיסטיקות.</Text>;
  }

  return (
    <View style={{ gap: 12, marginTop: 16 }}>
      {/* השבוע */}
      <Box style={{ backgroundColor: C.yellow, transform: [{ rotate: '-0.8deg' }] }}>
        <Text style={[S.h3, { color: C.onMark }]}>השבוע</Text>
        <Text style={[S.stHuge, { color: C.onMark }]}>{weekPct}%</Text>
        <Text style={[S.txt, { color: C.onMark }]}>{s.weekDone} מתוך {s.week.length} משימות בוצעו</Text>
        <View style={[S.stTrack, { backgroundColor: 'rgba(31,35,71,0.15)' }]}><View style={[S.stFill, { width: `${weekPct}%`, backgroundColor: C.pink }]} /></View>
      </Box>

      <View style={[S.row, S.gap8]}>
        <Big n={`${s.streak}🔥`} label={s.streak === 1 ? 'יום ברצף שסיימת הכל' : 'ימים ברצף שסיימת הכל'} color={C.pink} />
        <Big n={s.doneAll} label="בוצעו בסך הכל" />
        <Big n={s.late} label="באיחור עכשיו" color={s.late ? C.late : undefined} />
      </View>

      {/* לפי יום בשבוע */}
      <Box>
        <Text style={S.h3}>באיזה יום אתה הכי יעיל?</Text>
        {s.bestIdx >= 0 && s.wd[s.bestIdx].done ? (
          <Text style={S.small}>יום {DAY_NAMES[s.bestIdx]} — {s.wd[s.bestIdx].done} משימות בוצעו ({pct(s.wd[s.bestIdx].done, s.wd[s.bestIdx].all)}% ממה שתוכנן)</Text>
        ) : null}
        <View style={S.stBars}>
          {s.wd.map((x, i) => (
            <View key={i} style={S.stBarCol}>
              <Text style={S.stBarNum}>{x.all ? x.done : ''}</Text>
              <View style={[S.stBarBg, { height: 110 }]}>
                <View style={{ height: `${(x.all / maxWd) * 100}%`, width: '100%', justifyContent: 'flex-end', backgroundColor: C.line, borderRadius: 6 }}>
                  <View style={{ height: `${x.all ? (x.done / x.all) * 100 : 0}%`, backgroundColor: i === s.bestIdx ? C.pink : C.ink, borderRadius: 6 }} />
                </View>
              </View>
              <Text style={S.stBarLbl}>{LETTERS[i]}</Text>
            </View>
          ))}
        </View>
        <Text style={S.small}>אפור = תוכנן · צבעוני = בוצע</Text>
      </Box>

      {/* 4 שבועות */}
      <Box>
        <Text style={S.h3}>4 השבועות האחרונים</Text>
        {s.weeks.map((w) => (
          <View key={w.label} style={[S.row, S.gap8, { marginTop: 8 }]}>
            <Text style={[S.small, { width: 52 }]}>{w.label}</Text>
            <View style={[S.stTrack, S.grow, { marginTop: 0 }]}>
              <View style={[S.stFill, { width: `${(w.all / maxWk) * 100}%`, backgroundColor: C.line }]}>
                <View style={[S.stFill, { width: `${w.all ? (w.done / w.all) * 100 : 0}%`, backgroundColor: C.pink }]} />
              </View>
            </View>
            <Text style={[S.small, { width: 44, color: C.ink }]}>{w.done}/{w.all}</Text>
          </View>
        ))}
      </Box>

      {/* לפי סוג */}
      {s.cats.length ? (
        <Box>
          <Text style={S.h3}>לפי סוג</Text>
          {s.cats.map((c) => (
            <View key={c.k} style={[S.row, S.gap8, { marginTop: 8 }]}>
              <Text style={[S.small, { width: 64, color: c.col }]}>● {c.l}</Text>
              <View style={[S.stTrack, S.grow, { marginTop: 0 }]}>
                <View style={[S.stFill, { width: `${pct(c.done, c.all)}%`, backgroundColor: c.col }]} />
              </View>
              <Text style={[S.small, { width: 44, color: C.ink }]}>{c.done}/{c.all}</Text>
            </View>
          ))}
        </Box>
      ) : null}

      {s.timed ? (
        <Box>
          <Text style={S.h3}>בזמן</Text>
          <Text style={S.txt}>{pct(s.onTime, s.timed)}% מהמשימות בוצעו באותו יום שתוכננו ({s.onTime} מתוך {s.timed})</Text>
        </Box>
      ) : null}

      <Text style={S.small}>הסטטיסטיקה מחושבת מהמשימות שבאפליקציה. "מחק את כל מה שבוצע" מוחק גם את ההיסטוריה שלהן.</Text>
    </View>
  );
}
