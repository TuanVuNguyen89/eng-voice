// What the signed-in tabs share (the mobile twin of the web's Workspace.jsx): the topics, the
// server config, and the conversation open in Chat. Practice uses the topic saved in prefs.
// Everything is tagged with the learner it was loaded for, so signing in as someone else never
// shows the previous learner's data, without remounting the screens.
import type { Config, Topic } from '@shared/apiClient';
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
import { useAuth } from '@/state/auth';
import { usePrefs } from '@/state/prefs';

export type TopicTarget = 'chat' | 'practice';

export interface Chat {
  sessionId: string | null;
  topicId: string | null;
  hasTurns: boolean; // the learner has said something: switching topic asks first
  fresh: boolean; // brand new: Sao says the opening line out loud
}

interface WorkspaceState {
  topics: Topic[];
  topicsError: string;
  reloadTopics: () => void;
  config: Config | null;
  chat: Chat;
  chatError: string;
  chatTopic: Topic | null;
  practiceTopic: Topic | null;
  newChat: (topicId: string) => Promise<void>;
  openSession: (id: string, topicId: string) => void;
  setChatHasTurns: (has: boolean) => void;
  pickTopic: (topicId: string, target: TopicTarget) => void;
}

const NO_CHAT: Chat = { sessionId: null, topicId: null, hasTurns: false, fresh: false };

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
    Owned<{ topics: Topic[]; topicsError: string; config: Config | null }>
  >({
    owner: null,
    topics: [],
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
  const chatMine = chatState.owner === username;
  const chat = useMemo<Chat>(
    () =>
      chatMine
        ? {
            sessionId: chatState.sessionId,
            topicId: chatState.topicId,
            hasTurns: chatState.hasTurns,
            fresh: chatState.fresh,
          }
        : NO_CHAT,
    [chatMine, chatState.sessionId, chatState.topicId, chatState.hasTurns, chatState.fresh],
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
      .getConfig()
      .then((config) => setLoaded((l) => ({ ...l, config })))
      .catch(() =>
        setLoaded((l) => ({
          ...l,
          config: { ai_enabled: false, stt_enabled: false, min_app_version: null },
        })),
      );
  }, [username]);

  const newChat = useCallback(async (topicId: string) => {
    const { username: owner, chat: previous } = latest.current;
    setChatState((c) => ({ ...c, error: '' }));
    discardIfEmpty(previous.sessionId);
    try {
      const s = await api.createSession(topicId);
      setChatState({ owner, sessionId: s.id, topicId, hasTurns: false, fresh: true, error: '' });
    } catch (e) {
      setChatState({
        owner,
        ...NO_CHAT,
        topicId,
        error: `Could not start a conversation: ${(e as Error).message}`,
      });
    }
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
    (id: string, topicId: string) => {
      const { username: owner, chat: previous } = latest.current;
      if (id !== previous.sessionId) discardIfEmpty(previous.sessionId);
      setChatState({ owner, sessionId: id, topicId, hasTurns: true, fresh: false, error: '' });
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
      if (topicId === current.topicId && current.sessionId) return;
      const switchTopic = () => {
        update({ topicId });
        newChat(topicId);
      };
      if (!current.hasTurns) return switchTopic();
      const name = topics.find((t) => t.id === topicId)?.name ?? 'this topic';
      Alert.alert(
        `Switch to ${name}?`,
        'This starts a new conversation. The current one is saved in History, so you can continue it later.',
        [
          { text: 'Keep talking', style: 'cancel' },
          { text: 'Start new conversation', onPress: switchTopic },
        ],
      );
    },
    [topics, update, newChat],
  );

  const value = useMemo(() => {
    const find = (id: string | null) => topics.find((t) => t.id === id) || topics[0] || null;
    return {
      topics,
      topicsError: mine ? loaded.topicsError : '',
      reloadTopics,
      config: mine ? loaded.config : null,
      chat,
      chatError: chatMine ? chatState.error : '',
      chatTopic: find(chat.topicId),
      practiceTopic: find(prefs.topicId),
      newChat,
      openSession,
      setChatHasTurns,
      pickTopic,
    };
  }, [
    topics,
    mine,
    loaded.topicsError,
    loaded.config,
    reloadTopics,
    chat,
    chatMine,
    chatState.error,
    prefs.topicId,
    newChat,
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
