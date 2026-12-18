import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parsePath, pathOf } from '@shared/routes';
import { dueItems } from '@shared/vocab';
import BottomTabs from '../components/layout/BottomTabs';
import TopNav from '../components/layout/TopNav';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ChangePasswordDialog from '../features/settings/ChangePasswordDialog';
import FeedbackDialog from '../features/settings/FeedbackDialog';
import Celebration from '../features/goal/Celebration';
import NotebookPage from '../features/notebook/NotebookPage';
import Welcome from '../features/onboarding/Welcome';
import PlacementTest from '../features/placement/PlacementTest';
import PracticePage from '../features/practice/PracticePage';
import ProgressPage from '../features/progress/ProgressPage';
import ProfilePage from '../features/profile/ProfilePage';
import SettingsPage from '../features/settings/SettingsPage';
import TalkPage from '../features/talk/TalkPage';
import TopicPicker from '../features/talk/TopicPicker';
import { useConversation } from '../features/talk/useConversation';
import { useMastered } from '../hooks/useMastered';
import { setLanguage } from '../i18n';
import { deleteAccount, getConfig, getPlacement, getScenarios, getSession, getTopics } from '../lib/api';
import { englishVoices, voiceInputMode } from '../lib/speech';
import { loadPrefs, saveMasteredCache, savePrefs } from '../lib/storage';
import { applyTheme } from '../lib/theme';
import { localRoleplay, localTopic } from '../i18n/content';
import { leaveDialogEntry, popWasDialog } from '../lib/dialogHistory';
import { useProgress } from '../state/useProgress';
import { useVocab, VocabProvider } from '../state/vocab';
import { VoiceProvider } from '../state/voice';
import { tabIndex } from './tabs';

/** The signed-in app: loads what every screen needs, then shows the shell around the current screen. */
export default function Workspace({ username, onLogout }) {
  return (
    <VocabProvider>
      <Shell username={username} onLogout={onLogout} />
    </VocabProvider>
  );
}

function Shell({ username, onLogout }) {
  const { t, i18n } = useTranslation();
  const vocab = useVocab();
  const [prefs, setPrefs] = useState(loadPrefs);
  const [serverTopics, setTopics] = useState([]);
  const [serverScenarios, setScenarios] = useState([]);
  // Named in the interface language (the server's are English).
  const topics = useMemo(() => serverTopics.map((x) => localTopic(t, x)), [serverTopics, t]);
  const scenarios = useMemo(() => serverScenarios.map((x) => localRoleplay(t, x)), [serverScenarios, t]);
  const [config, setConfig] = useState(null);
  const [voices, setVoices] = useState([]);
  const [placement, setPlacement] = useState(null); // { latest, history }
  const [loadError, setLoadError] = useState('');
  // The screen comes from the address, so a reload or a bookmark lands where the learner was.
  const [start] = useState(() => parsePath(window.location.pathname));
  const [tab, setTab] = useState(start.tab);
  const [progressOpen, setProgressOpen] = useState(start.conversation); // a past conversation
  // An address with an open conversation (/talk/c/<id>) waits for it to load before syncing.
  const [routeReady, setRouteReady] = useState(!start.session);
  const [enter, setEnter] = useState('enter-up'); // slide direction of the screen coming in
  const [picker, setPicker] = useState(null); // null | 'talk' | 'practice': the topic picker
  const [testOpen, setTestOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState(null); // { topicId } | { scenarioId } to confirm
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleting, setDeleting] = useState(null); // { busy, error } while "delete account?" is open
  const conversation = useConversation();
  const progress = useProgress();
  const { mastered, mark: markMastered } = useMastered(username);
  const tabRef = useRef(tab);

  const update = (patch) =>
    setPrefs((p) => {
      const next = { ...p, ...patch };
      savePrefs(next);
      return next;
    });

  useEffect(() => {
    getTopics()
      .then(setTopics)
      .catch((e) => setLoadError(e.message));
    getScenarios()
      .then(setScenarios)
      .catch(() => {}); // role-plays stay hidden; topics still work
    getPlacement()
      .then(setPlacement)
      .catch(() => setPlacement({ latest: null, history: [] }));
    getConfig()
      .then(setConfig)
      .catch(() => setConfig({ ai_enabled: false, stt_enabled: false }));
    const loadVoices = () => setVoices(englishVoices());
    loadVoices();
    if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  // Today's goal: celebrate the moment the count reaches it (not on load, when it already had).
  const [celebrate, setCelebrate] = useState(null); // { count, streak } while the card shows
  const lastToday = useRef(null);
  useEffect(() => {
    const today = progress.data?.today_turns;
    if (today === undefined) return;
    const before = lastToday.current;
    lastToday.current = today;
    if (before !== null && before < prefs.dailyGoal && today >= prefs.dailyGoal) {
      setCelebrate({ count: today, streak: progress.data.streak || 0 });
    }
  }, [progress.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // The first visit (nothing said yet, no level test, not seen before on this browser): a short
  // welcome before the first conversation.
  const showWelcome =
    !prefs.onboarded && progress.data?.total_turns === 0 && placement !== null && !placement.latest;
  useEffect(() => {
    // A learner using the app in Vietnamese most likely wants explanations in Vietnamese too.
    if (showWelcome && i18n.language === 'vi' && prefs.explainLang !== 'vi') update({ explainLang: 'vi' });
  }, [showWelcome]); // eslint-disable-line react-hooks/exhaustive-deps

  function finishWelcome(next) {
    update({ onboarded: true });
    if (next === 'test') setTestOpen(true);
    if (next === 'talk') startConversation();
  }

  useEffect(() => applyTheme(prefs.theme), [prefs.theme]);
  useEffect(() => {
    if (prefs.uiLang) setLanguage(prefs.uiLang);
  }, [prefs.uiLang]);

  function goTo(next) {
    if (next !== 'progress') setProgressOpen(null); // Progress opens on its list next time
    if (next === tabRef.current) return;
    // Profile and Settings are not tabs: they rise in; the tabs slide by their order.
    const [from, to] = [tabIndex(tabRef.current), tabIndex(next)];
    setEnter(to < 0 || from < 0 ? 'enter-up' : to >= from ? 'enter-fwd' : 'enter-back');
    tabRef.current = next;
    setTab(next);
    if (next === 'talk' || next === 'progress' || next === 'profile') progress.reload();
  }

  // ----- the address bar and the browser's Back / Forward -----
  // The screen is the source of truth; the address follows it. Moving between screens adds a
  // history entry, so Back returns. Within Talk (another conversation, or leaving one) the entry is
  // replaced instead: Back should not reopen a conversation the learner has finished.
  // Open dialogs have one entry on top (lib/dialogHistory). Moving on while it is there first
  // steps back off it, then changes the screen's own entry (pending, applied on that popstate).
  const sessionId = conversation.session?.id || null;
  const path = pathOf({ tab, session: tab === 'talk' ? sessionId : null, conversation: progressOpen });
  const pendingNav = useRef(null); // { path, replace } waiting for the dialog's entry to go
  function writeAddress(to, replace) {
    const idx = window.history.state?.idx ?? 0;
    if (replace) window.history.replaceState({ idx }, '', to);
    else window.history.pushState({ idx: idx + 1 }, '', to);
  }
  useEffect(() => {
    if (!routeReady || path === window.location.pathname) return;
    const here = parsePath(window.location.pathname);
    const replace = !here.known || (here.tab === 'talk' && here.session && tab === 'talk');
    if (leaveDialogEntry()) {
      pendingNav.current = { path, replace }; // written once the step back has happened
      return;
    }
    writeAddress(path, replace);
  }, [path, routeReady]); // eslint-disable-line react-hooks/exhaustive-deps

  // Back / Forward: show the screen of the address.
  const onPopRef = useRef(null);
  onPopRef.current = () => {
    if (pendingNav.current) {
      const { path: to, replace } = pendingNav.current;
      pendingNav.current = null;
      writeAddress(to, replace);
      return;
    }
    if (popWasDialog()) return; // a dialog closed (or its entry was tidied up): same screen
    const r = parsePath(window.location.pathname);
    goTo(r.tab);
    setProgressOpen(r.conversation);
    if (r.tab !== 'talk') return;
    if (r.session && r.session !== sessionId) openById(r.session);
    else if (!r.session && sessionId) conversation.leave();
  };
  useEffect(() => {
    const onPop = () => onPopRef.current();
    window.addEventListener('popstate', onPop);
    if (start.session) openById(start.session).finally(() => setRouteReady(true));
    else if (!start.known) window.history.replaceState({ idx: 0 }, '', pathOf(start));
    return () => window.removeEventListener('popstate', onPop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Opens a conversation by its id (an address); a missing one leaves Talk's start screen. */
  async function openById(id) {
    try {
      const s = await getSession(id);
      conversation.open(s.id, s.topic_id, s.scenario?.id);
    } catch {
      /* deleted, or someone else's: the start screen */
    }
  }

  // The tab's title names the screen (and the browser's history list with it).
  useEffect(() => {
    document.title = `${t(`nav.${tab}`)} · Sao`;
  }, [tab, i18n.language]); // eslint-disable-line react-hooks/exhaustive-deps

  // ----- topics and conversations -----
  const findTopic = (id) => topics.find((x) => x.id === id) || topics[0] || null;
  const topic = findTopic(prefs.topicId); // the chosen topic (start screen, Practice)
  const session = conversation.session;
  const chatTopic = session ? findTopic(session.topicId) : null;
  const chatScenario = session?.scenarioId ? scenarios.find((s) => s.id === session.scenarioId) : null;

  async function startConversation(next = {}) {
    goTo('talk');
    if (next.scenarioId) await conversation.startRolePlay(next.scenarioId);
    else await conversation.start(next.topicId || topic?.id);
  }

  // Changing what to talk about mid-conversation starts a new one: ask first if the learner spoke.
  function switchTo(next) {
    if (!session) {
      if (next.scenarioId) startConversation(next);
      return;
    }
    if (conversation.spoke) setPendingSwitch(next);
    else startConversation(next);
  }

  function pickTopic(topicId) {
    const mode = picker;
    setPicker(null);
    update({ topicId });
    const changed = session && (topicId !== session.topicId || session.scenarioId);
    if (mode === 'talk' && changed) switchTo({ topicId });
  }

  function pickScenario(scenarioId) {
    setPicker(null);
    if (scenarioId !== session?.scenarioId) switchTo({ scenarioId });
  }

  function continueConversation(id, topicId, scenarioId) {
    conversation.open(id, topicId, scenarioId);
    goTo('talk');
  }

  /** Progress's "All conversations": the same as Back when the list is the entry before. */
  function closeProgressConversation() {
    if ((window.history.state?.idx ?? 0) > 0) window.history.back();
    else setProgressOpen(null);
  }

  // ----- account -----
  async function removeAccount() {
    if (deleting?.busy) return;
    setDeleting({ busy: true, error: '' });
    try {
      await deleteAccount();
      saveMasteredCache(null); // this browser's copy belonged to the deleted account
      onLogout();
    } catch (e) {
      setDeleting({ busy: false, error: t('settings.deleteFailed', { error: e.message }) });
    }
  }

  const voice = useMemo(
    () => ({ voiceName: prefs.voiceName, rate: prefs.rate }),
    [prefs.voiceName, prefs.rate],
  );
  // Which speech recognizer the screens use; null: none works in this browser (typing still does).
  const voiceInput = voiceInputMode(prefs.voiceInput, config?.stt_enabled);
  const dueCount = vocab?.items ? dueItems(vocab.items, vocab.now).length : 0;
  const aiEnabled = Boolean(config?.ai_enabled);
  const pendingTarget =
    pendingSwitch &&
    (pendingSwitch.scenarioId
      ? scenarios.find((s) => s.id === pendingSwitch.scenarioId)
      : findTopic(pendingSwitch.topicId));

  let screen;
  if (tab === 'talk') {
    screen = (
      <TalkPage
        username={username}
        conversation={conversation}
        topic={topic}
        chatTopic={chatTopic}
        chatScenario={chatScenario}
        todayTurns={progress.data?.today_turns}
        dailyGoal={prefs.dailyGoal}
        dueCount={dueCount}
        autoListen={prefs.autoListen}
        voiceInput={voiceInput}
        lang={prefs.explainLang}
        aiEnabled={aiEnabled}
        loadError={loadError}
        onStart={() => startConversation()}
        onPickTopic={() => setPicker('talk')}
        onReview={() => goTo('notebook')}
        onTurn={progress.reload}
        onContinue={continueConversation}
      />
    );
  } else if (tab === 'practice') {
    screen = (
      <PracticePage
        topic={topic}
        voiceInput={voiceInput}
        mastered={mastered}
        onMastered={markMastered}
        suggestedLevel={placement?.latest?.practice_level || 0}
        onPickTopic={() => setPicker('practice')}
        onTakeTest={() => setTestOpen(true)}
      />
    );
  } else if (tab === 'settings') {
    screen = (
      <SettingsPage
        prefs={prefs}
        update={update}
        voices={voices}
        config={config}
        voiceInput={voiceInput}
        onFeedback={() => setFeedbackOpen(true)}
      />
    );
  } else if (tab === 'profile') {
    screen = (
      <ProfilePage
        username={username}
        progress={progress}
        placement={placement}
        onTakeTest={() => setTestOpen(true)}
        onChangePassword={() => setPasswordOpen(true)}
        onDeleteAccount={() => setDeleting({ busy: false, error: '' })}
      />
    );
  } else if (tab === 'notebook') {
    screen = <NotebookPage voiceInput={voiceInput} aiEnabled={aiEnabled} onTalk={() => goTo('talk')} />;
  } else {
    screen = (
      <ProgressPage
        progress={progress}
        placement={placement}
        lang={prefs.explainLang}
        openId={progressOpen}
        onOpen={setProgressOpen}
        onCloseConversation={closeProgressConversation}
        onTakeTest={() => setTestOpen(true)}
        onContinue={continueConversation}
      />
    );
  }

  return (
    <VoiceProvider value={voice}>
      <div className="app">
        <TopNav
          tab={tab}
          onTab={goTo}
          streak={progress.data?.streak || 0}
          username={username}
          dueCount={dueCount}
          onProfile={() => goTo('profile')}
          onSettings={() => goTo('settings')}
          onLogout={onLogout}
          onTalk={() => (session ? goTo('talk') : startConversation())}
        />
        <main className="app-main">
          <div key={tab} className="screen page-enter" style={{ '--enter': enter }}>
            {screen}
          </div>
        </main>
        <BottomTabs tab={tab} onTab={goTo} dueCount={dueCount} />
      </div>

      <TopicPicker
        open={picker !== null}
        onClose={() => setPicker(null)}
        topics={topics}
        scenarios={picker === 'talk' ? scenarios : []}
        activeTopicId={
          picker === 'talk' && session ? (session.scenarioId ? null : session.topicId) : topic?.id
        }
        activeScenarioId={picker === 'talk' ? session?.scenarioId : null}
        onTopic={pickTopic}
        onScenario={pickScenario}
      />

      <Celebration done={celebrate} onClose={() => setCelebrate(null)} />

      <Welcome
        open={showWelcome}
        username={username}
        explainLang={prefs.explainLang}
        voiceInput={voiceInput}
        onExplainLang={(explainLang) => update({ explainLang })}
        onDone={finishWelcome}
      />

      <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} username={username} />

      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />

      <PlacementTest
        open={testOpen}
        onClose={() => setTestOpen(false)}
        voiceInput={voiceInput}
        lang={prefs.explainLang}
        onDone={(r) =>
          // A rough estimate that was not saved leaves the learner's level as it was.
          r.saved !== false &&
          setPlacement((p) => ({
            latest: r,
            history: [{ level: r.level, created_at: r.created_at }, ...(p?.history || [])],
          }))
        }
      />

      <ConfirmDialog
        open={!!pendingTarget}
        title={pendingTarget ? t('talk.switchTitle', { name: pendingTarget.name }) : ''}
        message={t('talk.switchBody')}
        confirmLabel={t('talk.switchConfirm')}
        cancelLabel={t('talk.keepTalking')}
        onConfirm={() => {
          const next = pendingSwitch;
          setPendingSwitch(null);
          startConversation(next);
        }}
        onCancel={() => setPendingSwitch(null)}
      />

      <ConfirmDialog
        open={!!deleting}
        danger
        busy={deleting?.busy}
        title={t('settings.deleteTitle')}
        message={deleting?.error || t('settings.deleteBody', { username })}
        confirmLabel={deleting?.busy ? t('common.deleting') : t('settings.deleteConfirm')}
        cancelLabel={t('settings.deleteCancel')}
        onConfirm={removeAccount}
        onCancel={() => setDeleting(null)}
      />
    </VoiceProvider>
  );
}
