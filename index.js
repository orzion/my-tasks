import { Platform } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

registerRootComponent(App);

// הווידג'ט למסך הבית (אנדרואיד בלבד)
if (Platform.OS === 'android') {
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  const { widgetTaskHandler } = require('./src/widget/handler');
  registerWidgetTaskHandler(widgetTaskHandler);
}
