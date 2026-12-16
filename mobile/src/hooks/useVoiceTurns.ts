// One conversation's turns with Sao (the mobile twin of the web's useVoiceTurns.js): Sao speaks,
// the learner answers by voice (or types), each turn comes back with feedback, and in hands-free
// mode Sao starts listening again after speaking. Use it in a component keyed by the session id.
import type { ApiError, Scenario } from '@shared/apiClient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, AppState } from 'react-native';
import { api } from '@/lib/api';
import type { ChatMessage } from '@/components/talk/MessageBubble';
import type { Phase } from '@/components/talk/MicDock';
import { micOpened, turnSent } from '@/lib/haptics';
import { refreshReminders } from '@/lib/notifications';
import { discardRecording, recordingUpload } from '@/lib/recording';
import {
  askingForMic,
  createTurnListener,
  hasRecognition,
  micErrorMessage,
  speak,
  stopSpeaking,
  type TurnListener,
} from '@/lib/speech';
import { usePrefs } from '@/state/prefs';

export type RolePlay = Scenario & { goals_done: number[] };

export function useVoiceTurns({ sessionId, fresh }: { sessionId: string; fresh: boolean }) {
  const { t } = useTranslation();
  const { prefs } = usePrefs();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [scenario, setScenario] = useState<RolePlay | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [live, setLive] = useState('');
  const [error, setError] = useState('');
  const [level] = useState(() => new Animated.Value(0));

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
    const token = speakRef.current; // the learner may leave the tab before the conversation loads
    api
      .getSession(sessionId)
      .then((s) => {
        if (!alive.current) return;
        setMessages(s.messages);
        setScenario(s.scenario);
        const last = s.messages[s.messages.length - 1];
        const stillHere = token === speakRef.current;
        if (fresh && stillHere && last && last.role === 'assistant') speakThenListen(last.text);
      })
      .catch((e: Error) => alive.current && setError(e.message));
    return () => {
      alive.current = false;
      cancelListening();
      interruptSao();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per conversation (the parent keys it)
  }, []);

  /** Stops listening and speaking, and goes back to idle (a turn being sent still finishes, silently). */
  const stop = useCallback(() => {
    cancelListening();
    interruptSao();
    setLive('');
    setPhase((p) => (p === 'thinking' ? p : 'idle'));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the helpers only touch refs
  }, []);

  // Leaving the tab or the app ends listening and speaking, like closing the web page would. The
  // mic permission dialog also takes the app out of "active" for a moment: that is not leaving.
  useFocusEffect(useCallback(() => stop, [stop]));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && !askingForMic()) stop();
    });
    return () => sub.remove();
  }, [stop]);

  function startListening() {
    if (listenerRef.current?.isRunning()) return;
    setError('');
    setLive('');
    if (!hasRecognition()) {
      setError(micErrorMessage('unavailable'));
      return;
    }
    const listener = createTurnListener({
      record: true,
      onPartial: (text) => alive.current && setLive(text),
      onFinal: (text, audio) => handleFinal(text, audio),
      onLevel: (l) => level.setValue(l),
      onDiscard: discardRecording, // silent, split or stopped turns: their WAV files leave the cache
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
    // Stop (or leaving the tab or the app) while Sao thinks bumps speakRef: the reply is still
    // shown when it comes, but Sao does not say it or open the mic.
    const token = speakRef.current;
    const movedOn = () => token !== speakRef.current;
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
      const goals = out.goals_done;
      if (goals) setScenario((s) => (s ? { ...s, goals_done: goals } : s));
      if (movedOn()) {
        setPhase((p) => (p === 'thinking' ? 'idle' : p));
        return;
      }
      await speakThenListen(out.assistant_message.text);
    } catch (e) {
      if (!alive.current) return;
      setMessages((m) => m.map((x) => (x.id === tempId ? { ...x, pending: false, failed: true } : x)));
      // Over the AI limit: that message alone. Otherwise just "not saved, try again".
      setError((e as ApiError).limit ? (e as Error).message : t('talk.unsaved'));
      setPhase((p) => (movedOn() && p !== 'thinking' ? p : 'idle'));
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

  /** The big mic: start, send now while listening, or cut Sao off while it speaks. */
  function pressMic() {
    if (phase === 'listening') {
      listenerRef.current?.finish();
    } else if (phase === 'speaking') {
      interruptSao();
      startListening();
    } else if (phase === 'idle') {
      startListening();
    }
  }

  function sendTyped(text: string) {
    if (!text.trim() || phase === 'thinking') return;
    cancelListening();
    interruptSao();
    sendTurn(text.trim(), null);
  }

  return { messages, scenario, phase, live, error, level, pressMic, stop, sendTyped };
}
