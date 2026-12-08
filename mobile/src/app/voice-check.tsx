// Development-only test bench for the speech layer: try speaking, turn listening and one-shot
// listening on a real phone before the Chat, Practice and Fix mistakes screens use them.
// Reached from Settings in development builds; release builds send it back.
import { Redirect, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Body, Button, Card, ErrorText, Heading, Screen } from '@/components/ui';
import {
  createTurnListener,
  englishVoices,
  hasRecognition,
  listenOnce,
  micErrorMessage,
  speak,
  stopListening,
  stopSpeaking,
  supportsRecording,
  type TurnListener,
  type Voice,
} from '@/speech';
import { usePrefs } from '@/state/prefs';
import { useTheme } from '@/theme';

const LINE = "Hi! I'm Sao. Tell me about your day, and take your time.";

function Meter({ level }: { level: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.divider, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(level * 100)}%`, height: '100%', backgroundColor: colors.mint }} />
    </View>
  );
}

export default function VoiceCheck() {
  if (!__DEV__) return <Redirect href="/" />;
  return <Bench />;
}

function Bench() {
  const router = useRouter();
  const { prefs } = usePrefs();
  const [voices, setVoices] = useState<Voice[] | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [live, setLive] = useState('');
  const [level, setLevel] = useState(0);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const listenerRef = useRef<TurnListener | null>(null);
  const startedRef = useRef(0);

  const note = (line: string) =>
    setLog((l) => [`${new Date().toLocaleTimeString()}  ${line}`, ...l].slice(0, 12));

  useEffect(() => {
    englishVoices().then(setVoices);
    return () => {
      listenerRef.current?.stop();
      stopListening();
      stopSpeaking();
    };
  }, []);

  async function say() {
    const t = Date.now();
    note('speaking...');
    await speak(LINE, { voiceName: prefs.voiceName, rate: prefs.rate });
    note(`spoke for ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }

  function startTurn() {
    setError('');
    setLive('');
    const listener = createTurnListener({
      record: true,
      onPartial: setLive,
      onLevel: setLevel,
      onFinal: (text, audio) => {
        setListening(false);
        note(`turn after ${((Date.now() - startedRef.current) / 1000).toFixed(1)} s: "${text}"`);
        note(audio ? `recording: ${audio.split('/').pop()}` : 'no recording');
      },
      onError: (code) => {
        setListening(false);
        setError(micErrorMessage(code));
        note(`error: ${code}`);
      },
    });
    listenerRef.current = listener;
    startedRef.current = Date.now();
    setListening(true);
    listener.start();
  }

  async function once() {
    setError('');
    note('listening once...');
    try {
      note(`heard: "${await listenOnce({ onLevel: setLevel })}"`);
    } catch (e) {
      note(`once failed: ${(e as Error).message}`);
    }
  }

  return (
    <Screen>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Heading>Voice check</Heading>
          <Button label="Done" onPress={() => router.back()} />
        </View>
        <Body tone="muted">
          Recognition {hasRecognition() ? 'available' : 'NOT available'} · recording{' '}
          {supportsRecording() ? 'supported' : 'not supported'} · {voices ? voices.length : '...'} English
          voices
        </Body>

        <Heading size={17}>Speak</Heading>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="🔊 Say a line" onPress={say} />
          <Button variant="ghost" label="Stop" onPress={stopSpeaking} />
        </View>

        <Heading size={17}>Turn listening (Chat)</Heading>
        <Body tone="muted">Talk, then stay quiet: it sends after 2 s, or 4 s after “...because”.</Body>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {listening ? (
            <>
              <Button label="Send now" onPress={() => listenerRef.current?.finish()} />
              <Button
                variant="ghost"
                label="Cancel"
                onPress={() => {
                  listenerRef.current?.stop();
                  setListening(false);
                  note('cancelled');
                }}
              />
            </>
          ) : (
            <Button label="🎤 Start" onPress={startTurn} />
          )}
          <Button variant="sun" label="Listen once (Practice)" onPress={once} />
        </View>
        <Meter level={level} />
        {!!live && <Body>“{live}”</Body>}
        {!!error && <ErrorText>{error}</ErrorText>}

        <Heading size={17}>Log</Heading>
        {log.map((line, i) => (
          <Body key={i} tone="muted" style={{ fontSize: 13 }}>
            {line}
          </Body>
        ))}
      </Card>
    </Screen>
  );
}
