import { useEffect, useState } from 'react';
import {
  createRolePlay,
  createSession,
  deleteAccount,
  deleteSession,
  getConfig,
  getPlacement,
  getScenarios,
  getTopics,
  hasTurns,
} from '../api';
import { englishVoices, voiceInputMode } from '../speech';
import { loadPrefs, saveMasteredCache, savePrefs } from '../storage';
import { useMastered } from '../useMastered';
import { VocabProvider } from '../vocab';
import { applyTheme } from '../theme';
import ChatPicker from './ChatPicker';
import ChatView from './ChatView';
import ConfirmDialog from './ConfirmDialog';
import DrillView from './DrillView';
import DueBadge from './DueBadge';
import HistoryView from './HistoryView';
import Mascot from './Mascot';
import Modal from './Modal';
import PlacementTest from './PlacementTest';
import PracticeView from './PracticeView';
import SettingsDialog from './SettingsDialog';
import TopicBar from './TopicBar';
import TopicPicker from './TopicPicker';
import VocabView from './VocabView';
import WordChips from './WordChips';

const TABS = [
  { id: 'chat', label: 'Chat', icon: '💬' },
  { id: 'practice', label: 'Practice', icon: '🎯' },
  { id: 'drill', label: 'Fix mistakes', icon: '🛠️' },
  { id: 'notebook', label: 'Notebook', icon: '📒' },
  { id: 'history', label: 'History', icon: '📜' },
];

// The signed-in app: header with tabs, the topic picker, and the tabs' views.
export default function Workspace({ username, onLogout }) {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [topics, setTopics] = useState([]);
  const [config, setConfig] = useState(null);
  const [voices, setVoices] = useState([]);
  const [tab, setTab] = useState('chat');
  const [sessionId, setSessionId] = useState(null);
  const [chatTopicId, setChatTopicId] = useState(null); // topic of the open conversation
  const [chatScenarioId, setChatScenarioId] = useState(null); // its role-play, if it is one
  const [scenarios, setScenarios] = useState([]);
  const [pickMode, setPickMode] = useState('topics'); // Chat picker: 'topics' | 'roleplay'
  const [placement, setPlacement] = useState(null); // { latest, history } of the placement test
  const [testOpen, setTestOpen] = useState(false);
  const [chatHasTurns, setChatHasTurns] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [error, setError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Waiting for "switch?" confirmation: { topicId } or { scenarioId }.
  const [pendingChat, setPendingChat] = useState(null);
  const [deleting, setDeleting] = useState(null); // null, or { busy, error } while "delete account?" is open
  const { mastered, mark: markMastered } = useMastered(username);

  const update = (patch) =>
    setPrefs((p) => {
      const next = { ...p, ...patch };
      savePrefs(next);
      return next;
    });

  async function removeAccount() {
    if (deleting?.busy) return;
    setDeleting({ busy: true, error: '' });
    try {
      await deleteAccount();
      saveMasteredCache(null); // this browser's copy belonged to the deleted account
      onLogout();
    } catch (e) {
      setDeleting({ busy: false, error: `${e.message} Your account was not deleted.` });
    }
  }

  useEffect(() => {
    getTopics()
      .then(setTopics)
      .catch((e) => setError(`Could not load topics: ${e.message}`));
    getPlacement()
      .then(setPlacement)
      .catch(() => setPlacement({ latest: null, history: [] }));
    getScenarios()
      .then(setScenarios)
      .catch(() => {}); // the Role-play list stays on "Loading"; topics still work
    getConfig()
      .then(setConfig)
      .catch(() => setConfig({ ai_enabled: false, stt_enabled: false }));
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
      setChatScenarioId(null);
      setChatHasTurns(false);
      setFresh(true);
      setTab('chat');
    } catch (e) {
      setError(`Could not start a conversation: ${e.message}`);
    }
  }

  async function newRolePlay(scenarioId) {
    setError('');
    discardIfEmpty(sessionId);
    try {
      const s = await createRolePlay(scenarioId);
      setSessionId(s.id);
      setChatTopicId(s.topic_id);
      setChatScenarioId(scenarioId);
      setChatHasTurns(false);
      setFresh(true);
      setTab('chat');
    } catch (e) {
      setError(`Could not start the role-play: ${e.message}`);
    }
  }

  function switchChat({ topicId, scenarioId }) {
    if (scenarioId) {
      newRolePlay(scenarioId);
      return;
    }
    update({ topicId });
    newChat(topicId);
  }

  // Leaving a conversation the learner has spoken in: ask first.
  function askOrSwitch(next) {
    setSheetOpen(false);
    if (chatHasTurns) setPendingChat(next);
    else switchChat(next);
  }

  // In Chat, a new topic means a new conversation: ask first if the learner has already spoken.
  // In Practice, it only changes the practice sentences.
  function pickTopic(topicId) {
    setSheetOpen(false);
    if (tab !== 'chat') {
      update({ topicId });
      return;
    }
    if (topicId === chatTopicId && !chatScenarioId) return;
    askOrSwitch({ topicId });
  }

  function pickScenario(scenarioId) {
    setSheetOpen(false);
    if (scenarioId === chatScenarioId) return;
    askOrSwitch({ scenarioId });
  }

  function openSession(id, topicId, scenarioId) {
    if (id !== sessionId) discardIfEmpty(sessionId);
    setSessionId(id);
    setChatTopicId(topicId);
    setChatScenarioId(scenarioId || null);
    if (scenarioId) setPickMode('roleplay');
    setChatHasTurns(true);
    setFresh(false);
    setTab('chat');
  }

  // Which speech recognizer the views use; null: none works in this browser (typing still does).
  const voiceInput = voiceInputMode(prefs.voiceInput, config?.stt_enabled);

  const findTopic = (id) => topics.find((t) => t.id === id) || topics[0];
  const chatTopic = findTopic(chatTopicId);
  const chatScenario = scenarios.find((s) => s.id === chatScenarioId) || null;
  const practiceTopic = findTopic(prefs.topicId);
  const showTopics = tab === 'chat' || tab === 'practice';
  // A role-play shows like a topic in the bar: its icon and name.
  const barTopic = tab === 'chat' ? chatScenario || chatTopic : practiceTopic;
  const pending =
    pendingChat &&
    (pendingChat.scenarioId
      ? scenarios.find((s) => s.id === pendingChat.scenarioId)
      : findTopic(pendingChat.topicId));
  const restartChat = () => (chatScenarioId ? newRolePlay(chatScenarioId) : newChat(chatTopic.id));
  const picker =
    tab === 'chat' ? (
      <ChatPicker
        mode={pickMode}
        onMode={setPickMode}
        topics={topics}
        scenarios={scenarios}
        topicId={chatTopic && chatTopic.id}
        scenarioId={chatScenarioId}
        onTopic={pickTopic}
        onScenario={pickScenario}
      />
    ) : (
      <TopicPicker topics={topics} activeId={barTopic && barTopic.id} onPick={pickTopic} />
    );

  return (
    <VocabProvider>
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
                {t.id === 'notebook' && <DueBadge />}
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
              {picker}
            </aside>
          )}

          <section className="main">
            {error && (
              <div className="status err" role="alert">
                {error}
              </div>
            )}

            {showTopics && barTopic && (
              <TopicBar
                topic={barTopic}
                onOpenPicker={() => setSheetOpen(true)}
                onNewChat={tab === 'chat' && sessionId ? restartChat : null}
              />
            )}

            {tab === 'chat' && chatTopic && sessionId && (
              <>
                <WordChips
                  words={(chatScenario || chatTopic).words}
                  voiceName={prefs.voiceName}
                  rate={prefs.rate}
                />
                <ChatView
                  key={sessionId}
                  sessionId={sessionId}
                  fresh={fresh}
                  voiceName={prefs.voiceName}
                  rate={prefs.rate}
                  autoListen={prefs.autoListen}
                  voiceInput={voiceInput}
                  lang={prefs.explainLang}
                  aiEnabled={Boolean(config?.ai_enabled)}
                  onHasTurns={setChatHasTurns}
                  onNewChat={restartChat}
                />
              </>
            )}

            {tab === 'practice' && (
              <PracticeView
                key={practiceTopic ? practiceTopic.id : 'none'}
                topic={practiceTopic}
                voiceName={prefs.voiceName}
                rate={prefs.rate}
                voiceInput={voiceInput}
                mastered={mastered}
                onMastered={markMastered}
                suggestedLevel={placement?.latest?.practice_level || 0}
                onTakeTest={placement ? () => setTestOpen(true) : null}
              />
            )}

            {tab === 'drill' && (
              <DrillView voiceName={prefs.voiceName} rate={prefs.rate} voiceInput={voiceInput} />
            )}

            {tab === 'notebook' && (
              <VocabView
                voiceName={prefs.voiceName}
                rate={prefs.rate}
                voiceInput={voiceInput}
                aiEnabled={Boolean(config?.ai_enabled)}
              />
            )}

            {tab === 'history' && (
              <HistoryView
                voiceName={prefs.voiceName}
                rate={prefs.rate}
                lang={prefs.explainLang}
                placement={placement}
                onTakeTest={() => setTestOpen(true)}
                onOpen={openSession}
              />
            )}
          </section>
        </main>

        <Modal
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={tab === 'chat' ? 'Talk about' : 'Practice topic'}
          variant="sheet"
        >
          {picker}
        </Modal>

        <PlacementTest
          open={testOpen}
          onClose={() => setTestOpen(false)}
          voiceName={prefs.voiceName}
          rate={prefs.rate}
          voiceInput={voiceInput}
          lang={prefs.explainLang}
          onDone={(r) =>
            setPlacement((p) => ({
              latest: r,
              history: [{ level: r.level, created_at: r.created_at }, ...(p?.history || [])],
            }))
          }
        />

        <SettingsDialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          prefs={prefs}
          update={update}
          voices={voices}
          config={config}
          username={username}
          voiceInput={voiceInput}
          onLogout={onLogout}
          onDeleteAccount={() => {
            setSettingsOpen(false);
            setDeleting({ busy: false, error: '' });
          }}
        />

        <ConfirmDialog
          open={!!deleting}
          danger
          title="Delete your account?"
          message={
            deleting?.error ||
            `This deletes ${username}, every conversation and every voice recording. It cannot be undone.`
          }
          confirmLabel={deleting?.busy ? 'Deleting...' : 'Delete forever'}
          cancelLabel="Keep my account"
          onConfirm={removeAccount}
          onCancel={() => !deleting?.busy && setDeleting(null)}
        />

        <ConfirmDialog
          open={!!pending}
          title={pending ? `Switch to ${pending.name}?` : ''}
          message="This starts a new conversation. The current one is saved in History, so you can continue it later."
          confirmLabel="Start new conversation"
          cancelLabel="Keep talking"
          onConfirm={() => {
            const next = pendingChat;
            setPendingChat(null);
            switchChat(next);
          }}
          onCancel={() => setPendingChat(null)}
        />
      </div>
    </VocabProvider>
  );
}
