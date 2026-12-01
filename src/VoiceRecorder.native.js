import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import {
  RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useTheme } from './styles';

// הקלטה קצרה וקלה: מונו, 16kHz, AAC — מספיק לדיבור ועולה מהר
const OPTIONS = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 48000,
  extension: Platform.OS === 'android' ? '.aac' : '.m4a',
  android: { extension: '.aac', outputFormat: 'aac_adts', audioEncoder: 'aac' },
};
const MIME = Platform.OS === 'android' ? 'audio/aac' : 'audio/mp4';
const MAX_SECONDS = 90;

export const canRecord = true;

// חלון "מקליט…" — מתחיל להקליט מיד כשהוא נפתח
export default function VoiceRecorder({ onResult, onCancel, onError }) {
  const { C, S } = useTheme();
  const recorder = useAudioRecorder(OPTIONS);
  const state = useAudioRecorderState(recorder, 250);
  const [ready, setReady] = useState(false);
  const finishing = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) throw new Error('צריך לאשר גישה למיקרופון בהגדרות הטלפון.');
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        if (!alive) return;
        recorder.record();
        setReady(true);
      } catch (e) {
        onError(e.message || String(e));
      }
    })();
    return () => { alive = false; };
  }, []);

  const secs = Math.floor((state.durationMillis || 0) / 1000);

  const finish = async (send) => {
    if (finishing.current) return;
    finishing.current = true;
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
      if (!send) return onCancel();
      if (secs < 1) return onError('ההקלטה קצרה מדי — החזק ודבר כמה שניות.');
      const base64 = await new File(recorder.uri).base64();
      onResult({ base64, mime: MIME });
    } catch (e) {
      onError(e.message || String(e));
    }
  };

  useEffect(() => { if (secs >= MAX_SECONDS) finish(true); }, [secs]);

  return (
    <View style={S.busy}>
      <View style={[S.busyCard, { gap: 12 }]}>
        <Text style={{ fontSize: 44 }}>🎙️</Text>
        <Text style={S.busyText}>{ready ? 'מקליט…' : 'מתכונן…'}</Text>
        <Text style={[S.timeTxt, { fontSize: 22 }]}>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</Text>
        <Text style={[S.small, { color: C.onMark, textAlign: 'center' }]}>
          תגיד את המשימות, למשל:{'\n'}"מחר בחמש פגישה עם המנחה, וביום שלישי חדר כושר"
        </Text>
        <View style={[S.row, S.gap8, { marginTop: 4 }]}>
          <Pressable style={[S.btn, { backgroundColor: C.onMark }]} onPress={() => finish(true)} disabled={!ready}>
            <Text style={[S.priTxt, { color: '#fff' }]}>סיימתי ✓</Text>
          </Pressable>
          <Pressable style={[S.btn, { borderWidth: 2, borderColor: C.onMark }]} onPress={() => finish(false)}>
            <Text style={[S.ghostTxt, { color: C.onMark }]}>ביטול</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
