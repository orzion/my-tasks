import { getAuth } from 'firebase/auth';

// במחשב (דפדפן): Firebase שומר את ההתחברות בדפדפן לבד
export function makeAuth(app) {
  return getAuth(app);
}
