import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';

// בטלפון: שומרים את ההתחברות כדי שלא תצטרך להתחבר בכל פתיחה
export function makeAuth(app) {
  return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}
