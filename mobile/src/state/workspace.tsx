// What the signed-in tabs share (the mobile twin of the web's Workspace.jsx): the topics and
// role-plays, the server config, and the conversation open in Talk. Practice uses the topic saved
// in prefs.
// Everything is tagged with the learner it was loaded for, so signing in as someone else never
// shows the previous learner's data, without remounting the screens.
import type { Config, Scenario, Session, Topic } from '@shared/apiClient';
import { useRouter } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Alert } from 'react-native';
import { api } from '@/api';
import i18n from '@/i18n';
import { useAuth } from '@/state/auth';
import { usePrefs } from '@/state/prefs';

export type TopicTarget = 'chat' | 'practice';

export interface Chat {
  sessionId: string | null;
  topicId: string | null;
  scenarioId: string | null; // a role-play: Sao plays a part and the learner has goals
  hasTurns: boolean; // the learner has said something: switching topic asks first
  fresh: boolean; // brand new: Sao says the opening line out loud
}

interface WorkspaceState {
  topics: Topic[];
  scenarios: Scenario[];
  topicsError: string;
  reloadTopics: () => void;
  config: Config | null;
  chat: Chat;
  chatError: string;
  chatTopic: Topic | null;
  chatScenario: Scenario | null;
  practiceTopic: Topic | null;
  newChat: (topicId: string) => Promise<void>;
  startRolePlay: (scenarioId: string) => Promise<void>;
  /** The same topic or role-play again, as a new conversation. */
  restartChat: () => Promise<void>;
  /** Back to Talk's start screen; an empty conversation is dropped. */
  leaveChat: () => void;
  openSession: (id: string, topicId: string, scenarioId?: string | null) => void;
  setChatHasTurns: (has: boolean) => void;
  pickTopic: (topicId: string, target: TopicTarget) => void;
}

const NO_CHAT: Chat = { sessionId: null, topicId: null, scenarioId: null, hasTurns: false, fresh: false };

type Owned<T> = T & { owner: string | null };

const WorkspaceContext = createContext<WorkspaceState | null>(null);

// A conversation the learner never spoke in is not kept: drop it when moving on.
async function discardIfEmpty(id: string | null) {
  if (!id) return;
  try {
    const r = await api.hasTurns(id);
    if (!r.has_turns) await api.deleteSession(id);
  } catch {
    /* keep it if the check fails */
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { username } = useAuth();
  const { prefs, update } = usePrefs();

  const [loaded, setLoaded] = useState<
    Owned<{ topics: Topic[]; scenarios: Scenario[]; topicsError: string; config: Config | null }>
  >({
    owner: null,
    topics: [],
    scenarios: [],
    topicsError: '',
    config: null,
  });
  const [chatState, setChatState] = useState<Owned<Chat & { error: string }>>({
    owner: null,
    ...NO_CHAT,
    error: '',
  });

  // This learner's view of the state; anything loaded for someone else counts as not loaded.
  const mine = loaded.owner === username;
  const topics = useMemo(() => (mine ? loaded.topics : []), [mine, loaded.topics]);
  const scenarios = useMemo(() => (mine ? loaded.scenarios : []), [mine, loaded.scenarios]);
  const chatMine = chatState.owner === username;
  const chat = useMemo<Chat>(
    () =>
      chatMine
        ? {
            sessionId: chatState.sessionId,
            topicId: chatState.topicId,
            scenarioId: chatState.scenarioId,
            hasTurns: chatState.hasTurns,
            fresh: chatState.fresh,
          }
        : NO_CHAT,
    [
      chatMine,
      chatState.sessionId,
      chatState.topicId,
      chatState.scenarioId,
      chatState.hasTurns,
      chatState.fresh,
    ],
  );

  // Callbacks read these without being re-created on every change.
  const latest = useRef({ username, chat });
  useEffect(() => {
    latest.current = { username, chat };
  }, [username, chat]);

  const reloadTopics = useCallback(() => {
    const owner = latest.current.username;
    if (!owner) return;
    setLoaded((l) => ({ ...l, topicsError: '' }));
    api
      .getTopics()
      .then((list) => setLoaded((l) => ({ ...l, owner, topics: list, topicsError: '' })))
      .catch((e: Error) => setLoaded((l) => ({ ...l, owner, topics: [], topicsError: e.message })));
  }, []);

  useEffect(() => {
    if (!username) return;
    api
      .getTopics()
      .then((list) => setLoaded((l) => ({ ...l, owner: username, topics: list, topicsError: '' })))
      .catch((e: Error) => setLoaded((l) => ({ ...l, owner: username, topics: [], topicsError: e.message })));
    api
      .getScenarios()
      .then((list) => setLoaded((l) => ({ ...l, scenarios: list })))
      .catch(() => setLoaded((l) => ({ ...l, scenarios: [] }))); // role-plays are optional
    api
      .getConfig()
      .then((config) => setLoaded((l) => ({ ...l, config })))
      .catch(() =>
        setLoaded((l) => ({
          ...l,
          config: { ai_enabled: false, stt_enabled: false, min_app_version: null },
        })),
      );
  }, [username]);

  // Starts a conversation made by `create`; the previous one is dropped if the learner never spoke.
  const begin = useCallback(
    async (create: () => Promise<Session>, topicId: string | null, scenarioId: string | null) => {
      const { username: owner, chat: previous } = latest.current;
      setChatState((c) => ({ ...c, error: '' }));
      discardIfEmpty(previous.sessionId);
      try {
        const s = await create();
        setChatState({
          owner,
          sessionId: s.id,
          topicId: s.topic_id,
          scenarioId,
          hasTurns: false,
          fresh: true,
          error: '',
        });
      } catch (e) {
        setChatState({
          owner,
          ...NO_CHAT,
          topicId,
          scenarioId,
          error: i18n.t('talk.startFailed', { error: (e as Error).message }),
        });
      }
    },
    [],
  );

  const newChat = useCallback(
    (topicId: string) => begin(() => api.createSession(topicId), topicId, null),
    [begin],
  );

  const startRolePlay = useCallback(
    (scenarioId: string) => begin(() => api.createRolePlay(scenarioId), null, scenarioId),
    [begin],
  );

  const restartChat = useCallback(async () => {
    const { chat: current } = latest.current;
    if (current.scenarioId) await startRolePlay(current.scenarioId);
    else if (current.topicId) await newChat(current.topicId);
  }, [newChat, startRolePlay]);

  const leaveChat = useCallback(() => {
    const { username: owner, chat: current } = latest.current;
    discardIfEmpty(current.sessionId);
    setChatState({ owner, ...NO_CHAT, topicId: current.topicId, error: '' });
  }, []);

  // First load: start a conversation on the remembered topic (or the first one), once per learner.
  const startedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!username || !topics.length || chatMine || startedFor.current === username) return;
    startedFor.current = username;
    const topicId = topics.some((t) => t.id === prefs.topicId) ? prefs.topicId! : topics[0].id;
    if (topicId !== prefs.topicId) update({ topicId });
    newChat(topicId);
  }, [username, topics, chatMine, prefs.topicId, update, newChat]);

  const openSession = useCallback(
    (id: string, topicId: string, scenarioId: string | null = null) => {
      const { username: owner, chat: previous } = latest.current;
      if (id !== previous.sessionId) discardIfEmpty(previous.sessionId);
      setChatState({ owner, sessionId: id, topicId, scenarioId, hasTurns: true, fresh: false, error: '' });
      router.navigate('/');
    },
    [router],
  );

  const setChatHasTurns = useCallback(
    (has: boolean) => setChatState((c) => (c.hasTurns === has ? c : { ...c, hasTurns: has })),
    [],
  );

  // In Chat, a new topic means a new conversation: ask first if the learner has already spoken.
  // In Practice, it only changes the practice sentences.
  const pickTopic = useCallback(
    (topicId: string, target: TopicTarget) => {
      if (target === 'practice') return update({ topicId });
      const current = latest.current.chat;
      if (topicId === current.topicId && current.sessionId && !current.scenarioId) return;
      const switchTopic = () => {
        update({ topicId });
        newChat(topicId);
      };
      if (!current.hasTurns) return switchTopic();
      const name = topics.find((t) => t.id === topicId)?.name ?? '';
      Alert.alert(i18n.t('talk.switchTitle', { name }), i18n.t('talk.switchBody'), [
        { text: i18n.t('talk.keepTalking'), style: 'cancel' },
        { text: i18n.t('talk.switchConfirm'), onPress: switchTopic },
      ]);
    },
    [topics, update, newChat],
  );

  const value = useMemo(() => {
    const find = (id: string | null) => topics.find((t) => t.id === id) || topics[0] || null;
    return {
      topics,
      scenarios,
      topicsError: mine ? loaded.topicsError : '',
      reloadTopics,
      config: mine ? loaded.config : null,
      chat,
      chatError: chatMine ? chatState.error : '',
      chatTopic: find(chat.topicId),
      chatScenario: scenarios.find((s) => s.id === chat.scenarioId) || null,
      practiceTopic: find(prefs.topicId),
      newChat,
      startRolePlay,
      restartChat,
      leaveChat,
      openSession,
      setChatHasTurns,
      pickTopic,
    };
  }, [
    topics,
    scenarios,
    mine,
    loaded.topicsError,
    loaded.config,
    reloadTopics,
    chat,
    chatMine,
    chatState.error,
    prefs.topicId,
    newChat,
    startRolePlay,
    restartChat,
    leaveChat,
    openSession,
    setChatHasTurns,
    pickTopic,
  ]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceState {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace needs a WorkspaceProvider');
  return value;
}
