import { requestWidgetUpdate } from 'react-native-android-widget';
import { TasksWidget } from './widget/TasksWidget';
import { widgetProps, writeSnapshot } from './widget/data';

// האפליקציה מעדכנת את הווידג'ט בכל שינוי במשימות
export async function syncWidget(tasks, mode, uid) {
  const slim = tasks.map(({ id, t, d, tm, done, rep, series, cat, n, rem, sub }) => ({ id, t, d, tm, done, rep, series, cat, n, rem, sub }));
  await writeSnapshot({ tasks: slim, mode, uid: uid || null, at: Date.now() });
  await requestWidgetUpdate({
    widgetName: 'Tasks',
    renderWidget: () => <TasksWidget {...widgetProps(slim)} />,
    widgetNotFound: () => {},
  });
}
