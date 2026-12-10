import { useEffect, useRef, useState } from 'react';
import { getSession, postTurn } from '../api';
import {
  createTurnListener,
  micErrorMessage,
  NO_VOICE_INPUT,
  speak,
  stopSpeaking,
  voiceErrorText,
} from '../speech';
import { createServerTurnListener } from '../serverSpeech';
import { useMicLevel } from '../micLevel';
import AudioClip from './AudioClip';
import Feedback from './Feedback';
import MissionCard from './MissionCard';
import Mascot from './Mascot';
import MessageRow from './MessageRow';
import Modal from './Modal';
import ReviewCard from './ReviewCard';
import { recordingType } from '../recording';

const STATUS_TEXT = {
  idle: 'Tap 🎤 and say something.',
  listening: 'Listening… pause when you are done, or tap Send.',
  transcribing: 'Writing down what you said…',
  thinking: 'Sao is thinking…',
  speaking: 'Sao is speaking. Tap 🎤 to cut in.',
};

// voiceInput: 'browser' (live words while speaking), 'server' (record, then transcribe) or null (type only).
// lang: 'en' | 'vi', the language Sao explains corrections, tips and the review in.
// aiEnabled: the server has AI feedback (a role-play's goals are only checked then).
// onNewChat: starts a new conversation on the same topic (offered after the review).
export default function ChatView({
  sessionId,
  fresh,
  voiceName,
  rate,
  autoListen,
  voiceInput,
  lang,
  aiEnabled,
  onHasTurns,
  onNewChat,
}) {
  const [messages, setMessages] = useState([]);
  const [phase, setPhase] = useState('idle'); // idle | listening | transcribing | thinking | speaking
  const [live, setLive] = useState('');
  const [error, setError] = useState('');
  const [typed, setTyped] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [scenario, setScenario] = useState(null); // a role-play's scenario and goals, else null

  // Refs keep async callbacks reading the latest values.
  const alive = useRef(true);
  const sessionRef = useRef(sessionId);
  const voiceRef = useRef(voiceName);
  const rateRef = useRef(rate);
  const autoRef = useRef(autoListen);
  const inputRef = useRef(voiceInput);
  const langRef = useRef(lang);
  const listenerRef = useRef(null);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const turnRef = useRef(0);
  const logRef = useRef(null);
  const micRef = useRef(null);
  const speakRef = useRef(0); // bumps when Sao is cut off, so a finished utterance does not start listening

  const micLevel = useMicLevel(micRef);

  sessionRef.current = sessionId;
  voiceRef.current = voiceName;
  rateRef.current = rate;
  autoRef.current = autoListen;
  inputRef.current = voiceInput;
  langRef.current = lang;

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
    if (!sessionId) return undefined;
    let cancelled = false;
    setMessages([]);
    setScenario(null);
    setPhase('idle');
    setLive('');
    setError('');
    cancelListening();
    getSession(sessionId)
      .then((s) => {
        if (cancelled || !alive.current) return;
        setMessages(s.messages);
        setScenario(s.scenario);
        const last = s.messages[s.messages.length - 1];
        // Speak the opening line once, only for a brand-new conversation.
        if (fresh && last && last.role === 'assistant') speakThenListen(last.text);
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, live]);

  const spoke = messages.some((m) => m.role === 'user' && !m.failed);
  useEffect(() => {
    if (onHasTurns) onHasTurns(spoke);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spoke]);

  // ----- recording (optional): saves the learner's voice per turn to MinIO -----
  async function startRecorder(token) {
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (token !== turnRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      micLevel.attach(stream);
      const type = recordingType();
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      rec.ondataavailable = (e) => e.data && e.data.size && chunksRef.current.push(e.data);
      rec.start();
      recorderRef.current = rec;
    } catch {
      recorderRef.current = null; // recording is optional; chat still works
    }
  }

  function stopRecorder() {
    return new Promise((resolve) => {
      const rec = recorderRef.current;
      recorderRef.current = null;
      const cleanup = () => {
        micLevel.detach();
        if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };
      if (!rec || rec.state === 'inactive') {
        cleanup();
        return resolve(null);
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

  // ----- conversation flow -----
  function cancelListening() {
    turnRef.current += 1;
    if (listenerRef.current) {
      listenerRef.current.stop();
      listenerRef.current = null;
    }
    if (recorderRef.current || streamRef.current) {
      stopRecorder();
    }
    micLevel.detach();
  }

  function startListening() {
    if (listenerRef.current && listenerRef.current.isRunning()) return;
    setError('');
    setLive('');
    const mode = inputRef.current;
    if (!mode) {
      setError(NO_VOICE_INPUT);
      return;
    }
    turnRef.current += 1;
    const token = turnRef.current;
    if (mode === 'server') {
      // The recording is the turn: it is transcribed when the learner stops, and kept with the turn.
      const listener = createServerTurnListener({
        onStream: (stream) => micLevel.attach(stream),
        onTranscribing: () => {
          micLevel.detach();
          if (alive.current) setPhase('transcribing');
        },
        onFinal: (t, blob) => handleFinal(t, blob),
        onError: (e) => {
          micLevel.detach();
          if (!alive.current) return;
          setError(voiceErrorText(e));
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
        onPartial: (t) => alive.current && setLive(t),
        onFinal: (t) => handleFinal(t),
        onError: (e) => {
          if (!alive.current) return;
          setError(micErrorMessage(e));
          setPhase('idle');
          setLive('');
        },
      });
      listenerRef.current = listener;
      listener.start();
      setPhase('listening');
      startRecorder(token);
    } catch (e) {
      setError(e.message);
      setPhase('idle');
    }
  }

  // recorded: the server listener's own recording; the browser listener records alongside instead.
  async function handleFinal(text, recorded) {
    listenerRef.current = null;
    micLevel.detach();
    const blob = recorded !== undefined ? recorded : await stopRecorder();
    if (!alive.current) return;
    setLive('');
    const clean = text.trim();
    if (!clean) {
      // Nothing heard: keep listening if hands-free mode is on.
      if (autoRef.current) startListening();
      else setPhase('idle');
      return;
    }
    await sendTurn(clean, blob);
  }

  async function sendTurn(text, blob) {
    const tempId = `tmp-${Date.now()}`;
    setMessages((m) => [
      ...m,
      { id: tempId, role: 'user', text, audio_url: null, feedback: null, pending: true },
    ]);
    setPhase('thinking');
    setError('');
    try {
      const out = await postTurn(sessionRef.current, text, blob, langRef.current);
      if (!alive.current) return;
      setMessages((m) => [...m.filter((x) => x.id !== tempId), out.user_message, out.assistant_message]);
      if (out.goals_done) setScenario((sc) => sc && { ...sc, goals_done: out.goals_done });
      await speakThenListen(out.assistant_message.text);
    } catch (e) {
      if (!alive.current) return;
      setMessages((m) => m.map((x) => (x.id === tempId ? { ...x, pending: false, failed: true } : x)));
      setError(`${e.message} (your message was not saved. Please try again.)`);
      setPhase('idle');
    }
  }

  async function speakThenListen(text) {
    speakRef.current += 1;
    const token = speakRef.current;
    setPhase('speaking');
    await speak(text, { voiceName: voiceRef.current, rate: rateRef.current });
    if (!alive.current || token !== speakRef.current) return; // cut off or stopped meanwhile
    if (autoRef.current) startListening();
    else setPhase('idle');
  }

  function interruptSao() {
    speakRef.current += 1;
    stopSpeaking();
  }

  function handleMicButton() {
    if (phase === 'listening') {
      listenerRef.current && listenerRef.current.finish(); // send now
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

  // The learner is done: stop listening and speaking, then show how the conversation went.
  function openReview() {
    handleStop();
    setReviewing(true);
  }

  function handleTypedSubmit(e) {
    e.preventDefault();
    const text = typed.trim();
    if (!text || phase === 'thinking') return;
    setTyped('');
    cancelListening();
    interruptSao();
    sendTurn(text, null);
  }

  const micDisabled = phase === 'thinking' || phase === 'transcribing';
  const micLabel =
    {
      listening: 'Send what you said now',
      speaking: 'Stop Sao and start speaking',
    }[phase] || 'Start speaking';
  // Only the newest feedback opens by itself; older ones fold into a one-line badge.
  const latestFeedbackId = [...messages].reverse().find((m) => m.role === 'user' && m.feedback)?.id;
  // Screen readers hear only Sao's newest reply, not every partial transcript.
  const lastReply = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="chat">
      <div className="chat-head">
        <Mascot mood={phase === 'transcribing' ? 'thinking' : phase} size={76} />
        <div className={`bubble-status ${error ? 'err' : ''}`} aria-live="polite">
          {error || STATUS_TEXT[phase]}
        </div>
        {spoke && (
          <button
            type="button"
            className="ghost finish"
            onClick={openReview}
            disabled={phase === 'thinking' || phase === 'transcribing'}
            aria-haspopup="dialog"
            aria-label="Finish and review this conversation"
          >
            <span aria-hidden="true">✓ Review</span>
          </button>
        )}
      </div>
      {scenario && (
        <MissionCard scenario={scenario} aiEnabled={aiEnabled} onReview={spoke ? openReview : null} />
      )}
      <div className="sr-only" aria-live="polite">
        {lastReply ? `Sao says: ${lastReply.text}` : ''}
      </div>
      <div className="log" ref={logRef}>
        {messages.map((m) => (
          <MessageRow
            key={m.id}
            sender={m.role}
            bubbleClass={m.failed ? 'failed' : ''}
            after={
              m.role === 'user' &&
              m.feedback && (
                <Feedback
                  key={m.id === latestFeedbackId ? `${m.id}-latest` : m.id}
                  feedback={m.feedback}
                  voiceName={voiceRef.current}
                  rate={rateRef.current}
                  defaultOpen={m.id === latestFeedbackId}
                />
              )
            }
          >
            <p>{m.text}</p>
            {(m.role === 'assistant' || m.audio_url || m.pending || m.failed) && (
              <div className="msg-tools">
                {m.role === 'assistant' && (
                  <button
                    type="button"
                    className="say listen"
                    onClick={() => speak(m.text, { voiceName: voiceRef.current, rate: rateRef.current })}
                  >
                    <span aria-hidden="true">🔊</span> Replay
                  </button>
                )}
                {m.audio_url && <AudioClip url={m.audio_url} />}
                {m.pending && <small className="muted">sending...</small>}
                {m.failed && <small className="err-text">not saved</small>}
              </div>
            )}
          </MessageRow>
        ))}
        {phase === 'listening' && live && (
          <MessageRow sender="user" bubbleClass="live-text">
            <p>{live}</p>
          </MessageRow>
        )}
        {phase === 'thinking' && (
          <MessageRow sender="assistant" mood="thinking" bubbleClass="typing">
            <p>…</p>
          </MessageRow>
        )}
      </div>

      <Modal open={reviewing} onClose={() => setReviewing(false)} title="Conversation review" wide>
        <ReviewCard sessionId={sessionId} voiceName={voiceName} rate={rate} lang={lang} />
        <div className="row modal-actions">
          <button type="button" className="ghost" onClick={() => setReviewing(false)}>
            Keep talking
          </button>
          {onNewChat && (
            <button
              type="button"
              className="primary"
              onClick={() => {
                setReviewing(false);
                onNewChat();
              }}
            >
              New conversation
            </button>
          )}
        </div>
      </Modal>

      <div className="controls">
        <button
          ref={micRef}
          type="button"
          className={`mic ${phase === 'listening' ? 'live' : ''}`}
          onClick={handleMicButton}
          disabled={micDisabled}
          title={micLabel}
          aria-label={micLabel}
        >
          {phase === 'listening' ? (
            <span className="mic-send">Send</span>
          ) : (
            <span aria-hidden="true">🎤</span>
          )}
        </button>
        {(phase === 'listening' || phase === 'transcribing' || phase === 'speaking') && (
          <button type="button" className="ghost" onClick={handleStop}>
            ⏹ Stop
          </button>
        )}
        <form className="composer" onSubmit={handleTypedSubmit}>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Or type English here..."
            aria-label="Type an English sentence"
            disabled={phase === 'thinking'}
          />
          <button type="submit" className="primary sun" disabled={phase === 'thinking' || !typed.trim()}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
