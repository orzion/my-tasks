import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { dueDate } from './dates';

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

// מבטל את כל התזכורות ומתזמן מחדש לפי רשימת המשימות הנוכחית
export async function rescheduleAll(tasks) {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = Date.now();
  const upcoming = tasks
    .filter((t) => !t.done && t.d && t.tm && (t.rem ?? 10) >= 0)
    .map((t) => ({ t, at: dueDate(t).getTime() - (t.rem ?? 10) * 60000 }))
    .filter((x) => x.at > now + 5000)
    .sort((a, b) => a.at - b.at)
    .slice(0, 60); // אנדרואיד/אייפון מגבילים את מספר התזכורות המתוזמנות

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
