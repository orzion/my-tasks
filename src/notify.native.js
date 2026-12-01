import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { dateKey, dueDate } from './dates';

const CHANNEL = 'tasks';

// איך מציגים התראה כשהאפליקציה פתוחה
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupNotifications() {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'תזכורות למשימות',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: 'default',
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

// סיכום בוקר: התראה אחת בכל בוקר לשבוע הקרוב, עם המשימות של אותו יום
function morningNotifications(tasks, morning) {
  if (!morning?.on || !/^\d\d:\d\d$/.test(morning.time || '')) return [];
  const [h, m] = morning.time.split(':').map(Number);
  const undated = tasks.filter((t) => !t.done && !t.d).length;
  const out = [];
  for (let i = 0; i < 7; i++) {
    const at = new Date();
    at.setDate(at.getDate() + i);
    at.setHours(h, m, 0, 0);
    if (at.getTime() < Date.now() + 5000) continue;
    const day = tasks
      .filter((t) => !t.done && t.d === dateKey(at))
      .sort((a, b) => (a.tm || '99').localeCompare(b.tm || '99'));
    if (!day.length && !undated) continue; // אין מה לספר — לא מציקים
    const lines = day.slice(0, 4).map((t) => (t.tm ? `${t.tm} ${t.t}` : `• ${t.t}`));
    if (day.length > 4) lines.push(`ועוד ${day.length - 4}…`);
    if (undated) lines.push(`+ ${undated} משימות בלי תאריך מחכות`);
    out.push({
      id: 'morning-' + i,
      at,
      title: day.length ? `☀️ בוקר טוב! היום ${day.length === 1 ? 'משימה אחת' : day.length + ' משימות'}` : '☀️ בוקר טוב! אין משימות להיום',
      body: lines.join('\n'),
    });
  }
  return out;
}

// מבטל את כל התזכורות ומתזמן מחדש לפי רשימת המשימות הנוכחית
export async function rescheduleAll(tasks, morning) {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const n of morningNotifications(tasks, morning)) {
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: { title: n.title, body: n.body, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: CHANNEL },
    });
  }
  const now = Date.now();
  const upcoming = tasks
    .filter((t) => !t.done && t.d && t.tm && (t.rem ?? 10) >= 0)
    .map((t) => ({ t, at: dueDate(t).getTime() - (t.rem ?? 10) * 60000 }))
    .filter((x) => x.at > now + 5000)
    .sort((a, b) => a.at - b.at)
    .slice(0, 50); // אנדרואיד/אייפון מגבילים את מספר התזכורות המתוזמנות (7 שמורות לסיכום הבוקר)

  for (const { t, at } of upcoming) {
    await Notifications.scheduleNotificationAsync({
      identifier: t.id,
      content: {
        title: '⏰ ' + t.t,
        body: (t.rem ? `בעוד ${t.rem >= 60 ? t.rem / 60 + ' שעות' : t.rem + ' דקות'} · ` : '') + `בשעה ${t.tm}` + (t.n ? `\n${t.n}` : ''),
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        channelId: CHANNEL,
      },
    });
  }
}
