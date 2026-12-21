import { useEffect, useRef, useState } from 'react';
import { getSession, postTurn } from '../../lib/api';
import { recordingType } from '../../lib/recording';
import { createServerTurnListener } from '../../lib/serverSpeech';
import { createTurnListener, speak, stopSpeaking } from '../../lib/speech';
import { useMicLevel } from '../../hooks/useMicLevel';

/**
 * The spoken conversation with Sao: loads the session, listens to the learner turn by turn,
 * sends each turn, then speaks Sao's reply (and, hands-free, listens again).
 *
 * phase: 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking'
 * error: { code } for a voice problem (translated by the UI), or { message } for anything else.
 * meterRef: the element whose CSS variable --level follows the learner's voice.
 */
export function useVoiceTurns({ sessionId, fresh, voice, autoListen, voiceInput, lang }) {
  const [messages, setMessages] = useState([]);
  const [scenario, setScenario] = useState(null); // a role-play's scenario and goals, else null
  const [phase, setPhase] = useState('idle');
  const [live, setLive] = useState(''); // what the browser hears while the learner speaks
  const [error, setError] = useState(null);

  // Refs keep async callbacks reading the latest values.
  const alive = useRef(true);
  const settings = useRef({});
  settings.current = { sessionId, voice, autoListen, voiceInput, lang };
  const listenerRef = useRef(null);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const turnRef = useRef(0); // bumps when listening is cancelled, so a late recording is dropped
  const speakRef = useRef(0); // bumps when Sao is cut off, so a finished utterance does not start listening
  const meterRef = useRef(null);
  const meter = useMicLevel(meterRef);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      cancelListening();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    setMessages([]);
    setScenario(null);
    setPhase('idle');
    setLive('');
    setError(null);
    cancelListening();
    getSession(sessionId)
      .then((s) => {
        if (cancelled || !alive.current) return;
        setMessages(s.messages);
        setScenario(s.scenario);
        const last = s.messages[s.messages.length - 1];
        // Speak the opening line once, only for a brand-new conversation.
        if (fresh && last?.role === 'assistant') speakThenListen(last.text);
      })
      .catch((e) => !cancelled && setError({ message: e.message }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // ----- recording (optional): saves the learner's voice per turn -----
  async function startRecorder(token) {
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (token !== turnRef.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      // Never leave an older stream running: only one recording at a time owns the mic.
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = stream;
      meter.attach(stream);
      const type = recordingType();
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      rec.ondataavailable = (e) => e.data?.size && chunksRef.current.push(e.data);
      rec.start();
      recorderRef.current = rec;
    } catch {
      recorderRef.current = null; // recording is optional; the conversation still works
    }
  }

  function stopRecorder() {
    return new Promise((resolve) => {
      const rec = recorderRef.current;
      recorderRef.current = null;
      const cleanup = () => {
        meter.detach();
        streamRef.current?.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      };
      if (!rec || rec.state === 'inactive') {
        cleanup();
        resolve(null);
        return;
      }
      rec.onstop = () => {
        const blob = chunksRef.current.length
          ? new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
          : null;
        cleanup();
        resolve(blob);
      };
      rec.stop();
    });
  }

  // ----- the turn loop -----
  function cancelListening() {
    turnRef.current += 1;
    listenerRef.current?.stop();
    listenerRef.current = null;
    if (recorderRef.current || streamRef.current) stopRecorder();
    meter.detach();
  }

  function startListening() {
    if (listenerRef.current?.isRunning()) return;
    setError(null);
    setLive('');
    const mode = settings.current.voiceInput;
    if (!mode) {
      setError({ code: 'no-voice-input' });
      return;
    }
    turnRef.current += 1;
    const token = turnRef.current;
    if (mode === 'server') {
      // The recording is the turn: transcribed when the learner stops, and kept with the turn.
      const listener = createServerTurnListener({
        onStream: (stream) => meter.attach(stream),
        onTranscribing: () => {
          meter.detach();
          if (alive.current) setPhase('transcribing');
        },
        onFinal: (text, blob) => handleFinal(text, blob),
        onError: (e) => {
          meter.detach();
          if (!alive.current) return;
          setError(e?.code ? { code: e.code, message: e.message } : { message: e?.message || String(e) });
          setPhase('idle');
        },
      });
      listenerRef.current = listener;
      listener.start();
      setPhase('listening');
      return;
    }
    try {
      const listener = createTurnListener({
        onPartial: (text) => alive.current && setLive(text),
        onFinal: (text) => handleFinal(text),
        onError: (code) => {
          turnRef.current += 1; // a recorder still starting for this turn drops its stream
          stopRecorder(); // the recognizer failed: let go of the recording and the mic too
          if (!alive.current) return;
          setError({ code });
          setPhase('idle');
          setLive('');
        },
      });
      listenerRef.current = listener;
      listener.start();
      setPhase('listening');
      startRecorder(token);
    } catch (e) {
      setError({ code: e.code, message: e.message });
      setPhase('idle');
    }
  }

  // recorded: the server listener's own recording; the browser listener records alongside instead.
  async function handleFinal(text, recorded) {
    turnRef.current += 1; // the turn is over: a recorder still waiting for the mic must not start
    listenerRef.current = null;
    meter.detach();
    const blob = recorded !== undefined ? recorded : await stopRecorder();
    if (!alive.current) return;
    setLive('');
    const clean = text.trim();
    if (!clean) {
      // Nothing heard: keep listening if hands-free mode is on.
      if (settings.current.autoListen) startListening();
      else setPhase('idle');
      return;
    }
    await sendTurn(clean, blob);
  }

  // typed: the sentence was typed, not spoken (Sao then gives no pronunciation tips).
  async function sendTurn(text, blob, typed = false) {
    const tempId = `tmp-${Date.now()}`;
    setMessages((m) => [
      ...m,
      { id: tempId, role: 'user', text, audio_url: null, feedback: null, pending: true },
    ]);
    setPhase('thinking');
    setError(null);
    // Stop or Finish while Sao thinks bumps speakRef: the reply is still shown, but not spoken.
    const token = speakRef.current;
    try {
      const out = await postTurn(settings.current.sessionId, text, blob, settings.current.lang, typed);
      if (!alive.current) return;
      setMessages((m) => [...m.filter((x) => x.id !== tempId), out.user_message, out.assistant_message]);
      if (out.goals_done) setScenario((sc) => sc && { ...sc, goals_done: out.goals_done });
      if (token !== speakRef.current) return;
      await speakThenListen(out.assistant_message.text);
    } catch (e) {
      if (!alive.current) return;
      setMessages((m) => m.map((x) => (x.id === tempId ? { ...x, pending: false, failed: true } : x)));
      console.warn('[turn]', e.message); // the learner sees only "not saved, try again"
      setError({ message: e.message, unsaved: !e.limit });
      if (token === speakRef.current) setPhase('idle'); // else the learner has moved on already
    }
  }

  async function speakThenListen(text) {
    speakRef.current += 1;
    const token = speakRef.current;
    setPhase('speaking');
    const finished = await speak(text, settings.current.voice);
    if (!alive.current || token !== speakRef.current) return; // cut off or stopped meanwhile
    // Cut off by another voice (a word chip, a Listen button): do not start listening over it.
    if (finished && settings.current.autoListen) startListening();
    else setPhase('idle');
  }

  function interruptSao() {
    speakRef.current += 1;
    stopSpeaking();
  }

  /** The big mic button: start, send now, or cut Sao off and speak. */
  function pressMic() {
    if (phase === 'listening') listenerRef.current?.finish();
    else if (phase === 'speaking') {
      interruptSao();
      startListening();
    } else if (phase === 'idle') startListening();
  }

  /** Stop listening and speaking. */
  function stop() {
    cancelListening();
    interruptSao();
    setLive('');
    setPhase('idle');
  }

  /** A typed sentence instead of a spoken one. */
  function sendTyped(text) {
    if (!text.trim() || phase === 'thinking') return;
    cancelListening();
    interruptSao();
    sendTurn(text.trim(), null, true);
  }

  return { messages, scenario, phase, live, error, meterRef, pressMic, stop, sendTyped };
}
