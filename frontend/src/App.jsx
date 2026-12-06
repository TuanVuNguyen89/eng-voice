import { useEffect, useState } from 'react';
import {
  createSession,
  deleteSession,
  getConfig,
  getTopics,
  hasTurns,
  login,
  setAuthLostHandler,
  setToken,
} from './api';
import { englishVoices, speak } from './speech';
import { applyTheme } from './theme';
import AuthView from './components/AuthView';
import ChatView from './components/ChatView';
import PracticeView from './components/PracticeView';
import HistoryView from './components/HistoryView';
import DrillView from './components/DrillView';
import Mascot from './components/Mascot';
import Modal from './components/Modal';
import TopicPicker from './components/TopicPicker';
import SettingsDialog from './components/SettingsDialog';
import ConfirmDialog from './components/ConfirmDialog';

const AUTH_KEY = 'speakbot.auth';
const PREFS_KEY = 'speakbot.prefs.v2';

// "Remember me" stores the login in localStorage (survives closing the browser).
// Otherwise it lives in sessionStorage (this tab only).
function loadAuth() {
  for (const store of [localStorage, sessionStorage]) {
    try {
      const saved = JSON.parse(store.getItem(AUTH_KEY) || 'null');
      if (saved) return saved;
    } catch {
      /* storage blocked */
    }
  }
  return null;
}

function saveAuth(value, remember = false) {
  try {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
    if (value) (remember ? localStorage : sessionStorage).setItem(AUTH_KEY, JSON.stringify(value));
  } catch {
    /* storage blocked: user logs in again after reload */
  }
}

export default function App() {
  const [auth, setAuth] = useState(null); // { username, token }
  const [checking, setChecking] = useState(true);

  function logout() {
    setToken(null);
    saveAuth(null);
    setAuth(null);
  }

  useEffect(() => {
    setAuthLostHandler(logout);
    const saved = loadAuth();
    if (!saved || !saved.token) {
      setChecking(false);
      return;
    }
    // Re-check the saved login once, so an old or changed password does not leave a broken session.
    setToken(saved.token);
    login()
      .then((me) => setAuth({ username: me.username, token: saved.token }))
      .catch(() => {
        setToken(null);
        saveAuth(null);
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <main className="auth">
        <div className="auth-loading" role="status">
          <Mascot mood="thinking" size={96} />
          <p className="muted">Checking sign-in...</p>
        </div>
      </main>
    );
  }

  if (!auth) {
    return (
      <AuthView
        onAuthed={(a, remember) => {
          saveAuth(a, remember);
          setAuth(a);
        }}
      />
    );
  }

  return <Workspace key={auth.username} username={auth.username} onLogout={logout} />;
}

function Workspace({ username, onLogout }) {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [topics, setTopics] = useState([]);
  const [config, setConfig] = useState(null);
  const [voices, setVoices] = useState([]);
  const [tab, setTab] = useState('chat');
  const [sessionId, setSessionId] = useState(null);
  const [chatTopicId, setChatTopicId] = useState(null); // topic of the open conversation
  const [chatHasTurns, setChatHasTurns] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [error, setError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pendingTopic, setPendingTopic] = useState(null); // waiting for "switch topic?" confirmation

  const update = (patch) =>
    setPrefs((p) => {
      const next = { ...p, ...patch };
      savePrefs(next);
      return next;
    });

  useEffect(() => {
    getTopics()
      .then(setTopics)
      .catch((e) => setError(`Could not load topics: ${e.message}`));
    getConfig()
      .then(setConfig)
      .catch(() => setConfig({ ai_enabled: false, model: '' }));
    const loadVoices = () => setVoices(englishVoices());
    loadVoices();
    if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  useEffect(() => {
    applyTheme(prefs.theme);
  }, [prefs.theme]);

  // First load: start a conversation on the remembered topic (or the first one).
  useEffect(() => {
    if (!topics.length || sessionId !== null) return;
    const topicId = topics.some((t) => t.id === prefs.topicId) ? prefs.topicId : topics[0].id;
    update({ topicId });
    newChat(topicId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topics]);

  // A conversation the learner never spoke in is not kept: drop it when moving on.
  async function discardIfEmpty(id) {
    if (!id) return;
    try {
      const r = await hasTurns(id);
      if (!r.has_turns) await deleteSession(id);
    } catch {
      /* keep it if the check fails */
    }
  }

  async function newChat(topicId) {
    setError('');
    discardIfEmpty(sessionId);
    try {
      const s = await createSession(topicId);
      setSessionId(s.id);
      setChatTopicId(topicId);
      setChatHasTurns(false);
      setFresh(true);
      setTab('chat');
    } catch (e) {
      setError(`Could not start a conversation: ${e.message}`);
    }
  }

  function switchChatTopic(topicId) {
    update({ topicId });
    newChat(topicId);
  }

  // In Chat, a new topic means a new conversation: ask first if the learner has already spoken.
  // In Practice, it only changes the practice sentences.
  function pickTopic(topicId) {
    setSheetOpen(false);
    if (tab !== 'chat') {
      update({ topicId });
      return;
    }
    if (topicId === chatTopicId) return;
    if (chatHasTurns) setPendingTopic(topicId);
    else switchChatTopic(topicId);
  }

  function openSession(id, topicId) {
    if (id !== sessionId) discardIfEmpty(sessionId);
    setSessionId(id);
    setChatTopicId(topicId);
    setChatHasTurns(true);
    setFresh(false);
    setTab('chat');
  }

  const findTopic = (id) => topics.find((t) => t.id === id) || topics[0];
  const chatTopic = findTopic(chatTopicId);
  const practiceTopic = findTopic(prefs.topicId);
  const showTopics = tab === 'chat' || tab === 'practice';
  const barTopic = tab === 'chat' ? chatTopic : practiceTopic;
  const pending = pendingTopic && findTopic(pendingTopic);

  return (
    <div className={`app tab-${tab}`}>
      <header>
        <div className="brand">
          <Mascot size={44} />
          <h1 className="display">
            <span className="brand-full">Speak English with </span>Sao
          </h1>
        </div>
        <nav className="tabs" aria-label="Main">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'tab active' : 'tab'}
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => setTab(t.id)}
            >
              <span className="tab-icon" aria-hidden="true">
                {t.icon}
              </span>
              <span className="tab-label">{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="account">
          <span className="muted desktop-only">{username}</span>
          <button
            type="button"
            className="ghost"
            onClick={() => setSettingsOpen(true)}
            aria-haspopup="dialog"
            aria-label="Settings"
          >
            <span aria-hidden="true">
              ⚙️<span className="desktop-only"> Settings</span>
            </span>
          </button>
          <button type="button" className="ghost desktop-only" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      <main className={`layout ${showTopics ? '' : 'solo'}`}>
        {showTopics && (
          <aside className="panel topics-panel" aria-label="Topics">
            <h2>{tab === 'chat' ? 'Talk about' : 'Practice topic'}</h2>
            <TopicPicker topics={topics} activeId={barTopic && barTopic.id} onPick={pickTopic} />
          </aside>
        )}

        <section className="main">
          {error && (
            <div className="status err" role="alert">
              {error}
            </div>
          )}

          {showTopics && barTopic && (
            <div className="topic-bar">
              <button
                type="button"
                className="ghost topic-switch"
                aria-haspopup="dialog"
                onClick={() => setSheetOpen(true)}
              >
                <span aria-hidden="true">{barTopic.icon}</span> {barTopic.name}{' '}
                <span aria-hidden="true">▾</span>
                <span className="sr-only">, change topic</span>
              </button>
              <span className="topic-label display">
                <span aria-hidden="true">{barTopic.icon}</span> {barTopic.name}
              </span>
              {tab === 'chat' && sessionId && (
                <button type="button" className="ghost new-chat" onClick={() => newChat(chatTopic.id)}>
                  <span aria-hidden="true">＋</span> New<span className="desktop-only"> conversation</span>
                </button>
              )}
            </div>
          )}

          {tab === 'chat' && chatTopic && sessionId && (
            <>
              <div className="topic-info">
                <div className="desktop-only">Suggested words (tap to hear):</div>
                <div className="chips">
                  {chatTopic.words.map((w) => (
                    <button
                      key={w}
                      type="button"
                      className="chip"
                      aria-label={`Listen to "${w}"`}
                      onClick={() => speakWord(w)}
                    >
                      <span aria-hidden="true">🔊</span> {w}
                    </button>
                  ))}
                </div>
              </div>
              <ChatView
                key={sessionId}
                sessionId={sessionId}
                fresh={fresh}
                voiceName={prefs.voiceName}
                rate={prefs.rate}
                autoListen={prefs.autoListen}
                onHasTurns={setChatHasTurns}
              />
            </>
          )}

          {tab === 'practice' && (
            <PracticeView
              key={practiceTopic ? practiceTopic.id : 'none'}
              topic={practiceTopic}
              voiceName={prefs.voiceName}
              rate={prefs.rate}
            />
          )}

          {tab === 'drill' && <DrillView voiceName={prefs.voiceName} rate={prefs.rate} />}

          {tab === 'history' && (
            <HistoryView voiceName={prefs.voiceName} rate={prefs.rate} onOpen={openSession} />
          )}
        </section>
      </main>

      <Modal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={tab === 'chat' ? 'Talk about' : 'Practice topic'}
        variant="sheet"
      >
        <TopicPicker topics={topics} activeId={barTopic && barTopic.id} onPick={pickTopic} />
      </Modal>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        update={update}
        voices={voices}
        config={config}
        username={username}
        onLogout={onLogout}
      />

      <ConfirmDialog
        open={!!pending}
        title={pending ? `Switch to ${pending.name}?` : ''}
        message="This starts a new conversation. The current one is saved in History, so you can continue it later."
        confirmLabel="Start new conversation"
        cancelLabel="Keep talking"
        onConfirm={() => {
          const id = pendingTopic;
          setPendingTopic(null);
          switchChatTopic(id);
        }}
        onCancel={() => setPendingTopic(null)}
      />
    </div>
  );
}

const TABS = [
  { id: 'chat', label: 'Chat', icon: '💬' },
  { id: 'practice', label: 'Practice', icon: '🎯' },
  { id: 'drill', label: 'Fix mistakes', icon: '🛠️' },
  { id: 'history', label: 'History', icon: '📜' },
];

const DEFAULT_PREFS = { topicId: null, voiceName: '', rate: 0.95, autoListen: true, theme: 'system' };

function loadPrefs() {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* storage blocked: keep defaults */
  }
}

function speakWord(word) {
  // Speak a single vocabulary word using the same voice settings from prefs.
  const prefs = loadPrefs();
  speak(word, { voiceName: prefs.voiceName, rate: prefs.rate });
}
