import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from './firebase';
import { useTheme } from './styles';

const ERR = {
  'auth/invalid-email': 'כתובת המייל לא תקינה',
  'auth/invalid-credential': 'מייל או סיסמה שגויים',
  'auth/wrong-password': 'סיסמה שגויה',
  'auth/user-not-found': 'אין משתמש עם המייל הזה — לחץ "הרשמה"',
  'auth/email-already-in-use': 'כבר יש משתמש עם המייל הזה — לחץ "התחבר"',
  'auth/weak-password': 'הסיסמה צריכה להיות לפחות 6 תווים',
  'auth/network-request-failed': 'אין חיבור לאינטרנט',
  'auth/operation-not-allowed': 'צריך להפעיל התחברות במייל וסיסמה ב-Firebase (ראה מדריך)',
};

export default function Login({ onSkip }) {
  const { C, S } = useTheme();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async (register) => {
    setErr('');
    if (!email.trim() || !pass) { setErr('מלא מייל וסיסמה'); return; }
    setBusy(true);
    try {
      if (register) await createUserWithEmailAndPassword(auth, email.trim(), pass);
      else await signInWithEmailAndPassword(auth, email.trim(), pass);
    } catch (e) {
      setErr(ERR[e.code] || 'שגיאה: ' + (e.code || e.message));
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={S.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[S.pad, { paddingTop: 48, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' }]} keyboardShouldPersistTaps="handled">
        <Text style={S.h1}>המשימות שלי</Text>
        <Text style={S.sub}>התחבר עם אותו מייל בטלפון ובמחשב — והמשימות יסתנכרנו ביניהם.</Text>
        <View>
          <Text style={S.label}>מייל</Text>
          <TextInput style={[S.input, { textAlign: 'left', writingDirection: 'ltr' }]} value={email} onChangeText={setEmail}
            autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
        </View>
        <View>
          <Text style={S.label}>סיסמה (לפחות 6 תווים)</Text>
          <TextInput style={[S.input, { textAlign: 'left', writingDirection: 'ltr' }]} value={pass} onChangeText={setPass}
            secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={() => go(false)} />
        </View>
        {err ? <Text style={[S.small, { color: C.acc }]}>{err}</Text> : null}
        {busy ? <ActivityIndicator color={C.acc} /> : (
          <View style={[S.row, S.gap8]}>
            <Pressable style={[S.btn, S.pri, S.grow]} onPress={() => go(false)}><Text style={S.priTxt}>התחבר</Text></Pressable>
            <Pressable style={[S.btn, S.ghost, S.grow]} onPress={() => go(true)}><Text style={S.ghostTxt}>הרשמה</Text></Pressable>
          </View>
        )}
        <Pressable onPress={onSkip} style={{ alignSelf: 'center' }}>
          <Text style={S.link}>המשך בלי סנכרון (רק במכשיר הזה)</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
