// One conversation with Sao (the mobile twin of the web's ChatView.jsx). Sao speaks, the learner
// answers by voice (or types), each turn comes back with feedback, and in hands-free mode Sao
// starts listening again after speaking. Mount it with key={sessionId}.
import type { Message } from '@shared/apiClient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, AppState, ScrollView, TextInput, View } from 'react-native';
import { api } from '@/api';
import AudioClip from '@/components/learning/AudioClip';
import Feedback from '@/components/Feedback';
import Mascot from '@/components/brand/Mascot';
import MessageRow, { BubbleText } from '@/components/MessageRow';
import MicButton from '@/components/MicButton';
import SayButton from '@/components/SayButton';
import { Body, Button } from '@/components/ui';
import { micOpened, turnSent } from '@/haptics';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { refreshReminders } from '@/notifications';
import { discardRecording, recordingUpload } from '@/recording';
import {
  createTurnListener,
  hasRecognition,
  micErrorMessage,
  speak,
  stopSpeaking,
  type TurnListener,
} from '@/speech';
import { usePrefs } from '@/state/prefs';
import { fonts, shape, useTheme } from '@/theme';

type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';
type ChatMessage = Message & { pending?: boolean; failed?: boolean };

const STATUS_TEXT: Record<Phase, string> = {
  idle: 'Tap 🎤 and say something.',
  listening: 'Listening… pause when you are done, or tap Send.',
  thinking: 'Sao is thinking…',
  speaking: 'Sao is speaking. Tap 🎤 to cut in.',
};

export default function ChatSession({
  sessionId,
  fresh,
  onHasTurns,
}: {
  sessionId: string;
  fresh: boolean;
  onHasTurns: (has: boolean) => void;
}) {
  const { colors, dark } = useTheme();
  const { prefs } = usePrefs();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [live, setLive] = useState('');
  const [error, setError] = useState('');
  const [typed, setTyped] = useState('');
  const [level] = useState(() => new Animated.Value(0));
  const { ref: frameRef, inset } = useKeyboardInset();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Async callbacks read the latest values through refs.
  const alive = useRef(true);
  const listenerRef = useRef<TurnListener | null>(null);
  const speakRef = useRef(0); // bumps when Sao is cut off, so a finished line does not start listening
  const prefsRef = useRef(prefs);
  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  function cancelListening() {
    listenerRef.current?.stop();
    listenerRef.current = null;
    level.setValue(0);
  }

  function interruptSao() {
    speakRef.current += 1;
    stopSpeaking();
  }

  // Load the conversation; a brand-new one starts with Sao saying the opening line.
  useEffect(() => {
    alive.current = true;
    api
      .getSession(sessionId)
      .then((s) => {
        if (!alive.current) return;
        setMessages(s.messages);
        const last = s.messages[s.messages.length - 1];
        if (fresh && last && last.role === 'assistant') speakThenListen(last.text);
      })
      .catch((e: Error) => alive.current && setError(e.message));
    return () => {
      alive.current = false;
      cancelListening();
      interruptSao();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per conversation (the parent keys it)
  }, []);

  // Leaving the tab or the app ends listening and speaking, like closing the web page would.
  const quiet = useCallback(() => {
    cancelListening();
    interruptSao();
    setLive('');
    setPhase((p) => (p === 'thinking' ? p : 'idle'));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the helpers only touch refs
  }, []);
  useFocusEffect(useCallback(() => quiet, [quiet]));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state !== 'active' && quiet());
    return () => sub.remove();
  }, [quiet]);

  const spoke = messages.some((m) => m.role === 'user' && !m.failed);
  useEffect(() => {
    onHasTurns(spoke);
  }, [spoke, onHasTurns]);

  // ----- conversation flow -----

  function startListening() {
    if (listenerRef.current?.isRunning()) return;
    setError('');
    setLive('');
    if (!hasRecognition()) {
      setError('Speech recognition is not available on this phone. Type below instead.');
      return;
    }
    const listener = createTurnListener({
      record: true,
      onPartial: (t) => alive.current && setLive(t),
      onFinal: (t, audio) => handleFinal(t, audio),
      onLevel: (l) => level.setValue(l),
      onError: (code) => {
        listenerRef.current = null;
        if (!alive.current) return;
        setError(micErrorMessage(code));
        setPhase('idle');
        setLive('');
      },
    });
    listenerRef.current = listener;
    setPhase('listening');
    micOpened();
    listener.start();
  }

  async function handleFinal(text: string, audio: string | null) {
    listenerRef.current = null;
    if (!alive.current) return discardRecording(audio);
    setLive('');
    const clean = text.trim();
    if (!clean) {
      discardRecording(audio);
      // Nothing heard: keep listening in hands-free mode.
      if (prefsRef.current.autoListen) startListening();
      else setPhase('idle');
      return;
    }
    turnSent();
    await sendTurn(clean, audio);
  }

  async function sendTurn(text: string, audio: string | null) {
    const tempId = `tmp-${Date.now()}`;
    const temp: ChatMessage = {
      id: tempId,
      role: 'user',
      text,
      audio_url: null,
      feedback: null,
      created_at: new Date().toISOString(),
      pending: true,
    };
    setMessages((m) => [...m, temp]);
    setPhase('thinking');
    setError('');
    try {
      const out = await api.postTurn(
        sessionId,
        text,
        audio ? recordingUpload(audio) : undefined,
        prefsRef.current.explainLang,
      );
      refreshReminders(); // practised today: no reminder tonight
      if (!alive.current) return;
      setMessages((m) => [...m.filter((x) => x.id !== tempId), out.user_message, out.assistant_message]);
      await speakThenListen(out.assistant_message.text);
    } catch (e) {
      if (!alive.current) return;
      setMessages((m) => m.map((x) => (x.id === tempId ? { ...x, pending: false, failed: true } : x)));
      setError(`${(e as Error).message} (your message was not saved. Please try again.)`);
      setPhase('idle');
    } finally {
      discardRecording(audio);
    }
  }

  async function speakThenListen(text: string) {
    speakRef.current += 1;
    const token = speakRef.current;
    setPhase('speaking');
    const { voiceName, rate } = prefsRef.current;
    await speak(text, { voiceName, rate });
    if (!alive.current || token !== speakRef.current) return; // cut off or stopped meanwhile
    if (prefsRef.current.autoListen) startListening();
    else setPhase('idle');
  }

  function handleMicButton() {
    if (phase === 'listening') {
      listenerRef.current?.finish(); // send now
    } else if (phase === 'speaking') {
      interruptSao(); // the learner cuts in
      startListening();
    } else if (phase === 'idle') {
      startListening();
    }
  }

  function handleStop() {
    cancelListening();
    interruptSao();
    setLive('');
    setPhase('idle');
  }

  function handleTypedSubmit() {
    const text = typed.trim();
    if (!text || phase === 'thinking') return;
    setTyped('');
    cancelListening();
    interruptSao();
    sendTurn(text, null);
  }

  const micLabel =
    phase === 'listening'
      ? 'Send what you said now'
      : phase === 'speaking'
        ? 'Stop Sao and start speaking'
        : 'Start speaking';
  // Only the newest feedback opens by itself; older ones fold into a one-line badge.
  const latestFeedbackId = [...messages].reverse().find((m) => m.role === 'user' && m.feedback)?.id;

  return (
    <View ref={frameRef} style={{ flex: 1, paddingBottom: inset }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
        <Mascot mood={phase} size={56} />
        <View
          accessibilityLiveRegion="polite"
          style={{
            flex: 1,
            backgroundColor: error ? colors.badBg : colors.surface,
            borderColor: colors.line,
            borderWidth: 2.5,
            borderRadius: 16,
            paddingVertical: 8,
            paddingHorizontal: 12,
          }}
        >
          <Body tone={error ? 'bad' : 'ink'} bold style={{ fontSize: 15 }}>
            {error || STATUS_TEXT[phase]}
          </Body>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingVertical: 8 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((m) => {
          const state = m.failed ? 'failed' : 'normal';
          return (
            <MessageRow
              key={m.id}
              sender={m.role}
              state={state}
              after={
                m.role === 'user' &&
                m.feedback && (
                  <Feedback
                    key={m.id === latestFeedbackId ? `${m.id}-latest` : m.id}
                    feedback={m.feedback}
                    defaultOpen={m.id === latestFeedbackId}
                  />
                )
              }
            >
              <BubbleText sender={m.role} state={state}>
                {m.text}
              </BubbleText>
              {(m.role === 'assistant' || m.audio_url || m.pending || m.failed) && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {m.role === 'assistant' && <SayButton text={m.text} label="Replay" />}
                  {!!m.audio_url && <AudioClip url={m.audio_url} />}
                  {m.pending && <BubbleText sender="user">sending...</BubbleText>}
                  {m.failed && (
                    <Body tone="bad" bold style={{ fontSize: 13 }}>
                      not saved
                    </Body>
                  )}
                </View>
              )}
            </MessageRow>
          );
        })}
        {phase === 'listening' && !!live && (
          <MessageRow sender="user" state="live">
            <BubbleText sender="user" state="live">
              {live}
            </BubbleText>
          </MessageRow>
        )}
        {phase === 'thinking' && (
          <MessageRow sender="assistant" mood="thinking" state="typing">
            <BubbleText sender="assistant" state="typing">
              …
            </BubbleText>
          </MessageRow>
        )}
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8 }}>
        <MicButton
          live={phase === 'listening'}
          level={level}
          disabled={phase === 'thinking'}
          label={micLabel}
          onPress={handleMicButton}
        />
        {phase === 'listening' || phase === 'speaking' ? (
          <Button label="⏹ Stop" onPress={handleStop} />
        ) : (
          <TextInput
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={handleTypedSubmit}
            placeholder="Or type English here..."
            placeholderTextColor={colors.muted}
            accessibilityLabel="Type an English sentence"
            editable={phase !== 'thinking'}
            returnKeyType="send"
            submitBehavior="submit"
            keyboardAppearance={dark ? 'dark' : 'light'}
            autoCorrect
            style={{
              flex: 1,
              minHeight: shape.touch + 4,
              borderWidth: shape.edge,
              borderColor: colors.line,
              borderRadius: shape.radiusSm,
              backgroundColor: colors.surface,
              color: colors.ink,
              paddingHorizontal: 12,
              fontFamily: fonts.body,
              fontSize: 16,
            }}
          />
        )}
        {phase !== 'listening' && phase !== 'speaking' && !!typed.trim() && (
          <Button variant="sun" label="Send" onPress={handleTypedSubmit} disabled={phase === 'thinking'} />
        )}
      </View>
    </View>
  );
}
