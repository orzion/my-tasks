import { FlexWidget, ListWidget, TextWidget } from 'react-native-android-widget';

// הווידג'ט למסך הבית: פתק צהוב עם המשימות של היום. לחיצה על משימה מסמנת "בוצע".
const INK = '#1f2347';
const MUT = '#6b6a55';
const PINK = '#e0397b';
const YELLOW = '#ffe14d';
const LINE = '#e9c93a';

export function TasksWidget({ dayTitle, items, doneCount, total, more }) {
  return (
    <FlexWidget
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: YELLOW, borderRadius: 22, padding: 14, flexDirection: 'column' }}
    >
      <FlexWidget clickAction="OPEN_APP" style={{ width: 'match_parent', flexDirection: 'column', alignItems: 'flex-end' }}>
        <TextWidget text="המשימות שלי" style={{ fontSize: 28, fontFamily: 'AmaticSC_700Bold', color: INK, textAlign: 'right' }} />
        <TextWidget
          text={`${dayTitle}${total ? ` · ${doneCount}/${total} בוצעו` : ''}`}
          style={{ fontSize: 12, fontFamily: 'Rubik_400Regular', color: MUT, textAlign: 'right' }}
        />
      </FlexWidget>

      <FlexWidget style={{ width: 'match_parent', height: 2, backgroundColor: LINE, marginTop: 6, marginBottom: 4 }} />

      {items.length ? (
        <ListWidget style={{ width: 'match_parent', height: 'match_parent' }}>
          {items.map((t) => (
            <FlexWidget
              key={t.id}
              clickAction="TOGGLE"
              clickActionData={{ id: t.id }}
              accessibilityLabel={t.done ? `${t.t} — בוצע` : `${t.t} — לחץ לסימון כבוצע`}
              style={{ width: 'match_parent', flexDirection: 'column', alignItems: 'flex-end', paddingVertical: 6 }}
            >
              <TextWidget
                text={`${t.t}  ${t.done ? '✓' : '○'}`}
                maxLines={2}
                truncate="END"
                style={{ fontSize: 15, fontFamily: 'Rubik_500Medium', color: t.done ? MUT : INK, textAlign: 'right' }}
              />
              {t.tm || t.overdue ? (
                <TextWidget
                  text={[t.overdue ? 'באיחור' : '', t.tm].filter(Boolean).join(' · ')}
                  style={{ fontSize: 12, fontFamily: 'Rubik_500Medium', color: t.overdue ? '#d93a2b' : PINK, textAlign: 'right' }}
                />
              ) : null}
            </FlexWidget>
          ))}
          {more ? (
            <FlexWidget clickAction="OPEN_APP" style={{ width: 'match_parent', alignItems: 'flex-end', paddingVertical: 6 }}>
              <TextWidget text={`ועוד ${more}… פתח את האפליקציה`} style={{ fontSize: 12, fontFamily: 'Rubik_400Regular', color: MUT, textAlign: 'right' }} />
            </FlexWidget>
          ) : null}
        </ListWidget>
      ) : (
        <FlexWidget clickAction="OPEN_APP" style={{ width: 'match_parent', height: 'match_parent', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
          <TextWidget text="✓" style={{ fontSize: 40, color: PINK, fontFamily: 'Rubik_500Medium' }} />
          <TextWidget text={total ? 'הכל בוצע להיום!' : 'אין משימות להיום'} style={{ fontSize: 24, fontFamily: 'AmaticSC_700Bold', color: INK }} />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
