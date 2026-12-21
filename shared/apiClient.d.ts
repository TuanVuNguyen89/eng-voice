// Types for apiClient.js, used by the TypeScript mobile app. Shapes match backend/app/api/.

export interface Feedback {
  score: number | null;
  corrections: { said: string; better: string; why: string }[];
  tips: { word: string; tip: string }[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  audio_url: string | null; // server path such as /api/audio/...; see absoluteUrl()
  feedback: Feedback | null;
  created_at: string;
}

export interface Scenario {
  id: string;
  name: string;
  icon: string;
  topic_id: string; // the topic its words come from
  setting: string;
  sao_role: string;
  learner_role: string;
  goals: string[];
  words: string[];
}

export interface SessionSummary {
  id: string;
  topic_id: string;
  topic_name: string; // the scenario's name for a role-play
  title: string;
  created_at: string;
  last_active_at: string; // the learner's last sentence here (or when it was opened)
  ended_at: string | null; // set once the learner is done with it
  scenario: (Scenario & { goals_done: number[] }) | null; // 0-based indexes into goals
}

export interface Session extends SessionSummary {
  messages: Message[];
}

/** The conversation the start screen offers to continue (GET /sessions/latest). */
export interface LatestSession extends SessionSummary {
  turns: number; // the learner's sentences
  last_reply: string; // Sao's last line, shortened
}

export interface SessionListItem extends SessionSummary {
  message_count: number; // Sao's lines too
  turns: number; // the learner's sentences
  avg_score: number | null;
}

export interface Sample {
  text: string;
  level: 1 | 2 | 3;
  focus?: string;
}

export interface Topic {
  id: string;
  name: string;
  icon: string;
  starter: string;
  starters: string[];
  followups: string[];
  words: string[];
  samples: Sample[];
}

export interface ProgressDay {
  date: string; // YYYY-MM-DD in the learner's time zone
  turns: number;
  avg_score: number | null;
}

export interface Progress {
  days: ProgressDay[];
  streak: number;
  today_turns: number;
  total_turns: number;
  avg_score_7d: number | null;
}

export interface Drills {
  sentences: { said: string; better: string; why: string }[];
  words: { word: string; tip: string }[];
}

// The language Sao explains corrections, tips and reviews in. The conversation itself stays English.
export type ExplainLang = 'en' | 'vi';

// GET /api/sessions/{id}/review, see backend/app/services/review.py.
export interface SessionReview {
  turns: number;
  words: number;
  avg_score: number | null;
  corrections: { said: string; better: string; why: string }[];
  tips: { word: string; tip: string }[];
  overall: string; // '' when the AI did not write a note (ai: false)
  strengths: string[];
  phrases: { phrase: string; meaning: string }[];
  next_step: string;
  ai: boolean;
  lang: ExplainLang; // language of the explanations and the note
}

export type VocabKind = 'phrase' | 'fix' | 'word';
export type Grade = 'again' | 'hard' | 'good' | 'easy';

// One notebook entry (see backend/app/services/vocab.py for what prompt and note hold per kind).
export interface VocabItem {
  id: string;
  kind: VocabKind;
  text: string; // what the learner says
  prompt: string;
  note: string;
  vi: string | null; // Vietnamese explanation, when the AI wrote one
  reps: number;
  lapses: number;
  interval: number; // days
  due_at: string;
  reviewed_at: string | null;
  created_at: string;
  next: Record<Grade, number>; // days until the next review per grade; 0: in ten minutes
}

export interface NewVocabItem {
  kind?: VocabKind; // default 'phrase'
  text: string;
  prompt?: string;
  note?: string;
}

export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface PlacementTest {
  reads: { id: string; level: Level; text: string }[];
  questions: { id: string; text: string }[];
}

export interface PlacementResult {
  level: Level;
  scores: {
    pronunciation: number | null;
    grammar: number | null;
    vocabulary: number | null;
    fluency: number | null;
  };
  summary: string;
  strengths: string[];
  focus: string[];
  practice_level: 1 | 2 | 3; // Practice difficulty that suits the level
  ai: boolean; // false: a rough estimate without the AI
  lang: ExplainLang;
  reads: { id: string; score: number }[];
  created_at: string;
  /** false: a rough estimate that was not saved, so the earlier AI-rated level (kept_level) stays */
  saved?: false;
  kept_level?: Level;
}

export interface Config {
  ai_enabled: boolean;
  stt_enabled: boolean; // transcribe() works
  min_app_version: string | null;
}

/** What the apps may read before sign-in. */
export interface ClientConfig {
  sentry_dsn: string | null;
  environment: string;
  min_app_version: string | null;
}

/** register / signIn: the token to send from now on (setToken) and to save. */
export interface SignedIn {
  username: string;
  token: string;
}

/** A device signed in to the account (GET /api/auth/sessions). */
export interface Device {
  id: string;
  device: string; // "web Chrome/147.0.0.0", "ios 0.2.0", or "" for an unnamed one
  created_at: string;
  last_used_at: string;
  current: boolean; // the device asking
}

export type Plan = 'free' | 'premium';

/** GET /api/usage: the learner's plan and today's AI use. */
export interface Usage {
  plan: Plan;
  plan_until: string | null; // ISO time premium ends; null = free, or premium with no end
  used_today: number;
  daily_limit: number | null; // null = no limit
}

export interface Api {
  setToken(value: string | null): void;
  setAuthLostHandler(fn: (() => void) | null): void;
  authHeaders(extra?: Record<string, string>): Record<string, string>;
  absoluteUrl(path: string): string;

  register(username: string, password: string, device?: string): Promise<SignedIn>;
  signIn(username: string, password: string, device?: string): Promise<SignedIn>;
  upgradeSession(device?: string): Promise<SignedIn>;
  me(): Promise<{ username: string }>;
  logout(): Promise<null>;
  changePassword(currentPassword: string, newPassword: string): Promise<{ ended: number }>;
  getDevices(): Promise<Device[]>;
  logoutOthers(): Promise<{ ended: number }>;
  deleteAccount(): Promise<null>;
  sendFeedback(kind: 'bug' | 'idea' | 'other', message: string, app?: string): Promise<{ ok: true }>;

  getConfig(): Promise<Config>;
  getClientConfig(): Promise<ClientConfig>;
  getUsage(): Promise<Usage>;
  getTopics(): Promise<Topic[]>;
  getDrills(): Promise<Drills>;
  getProgress(): Promise<Progress>;
  getMastered(): Promise<{ sentences: string[] }>;
  addMastered(sentences: string[]): Promise<{ sentences: string[] }>;

  listVocab(): Promise<{ items: VocabItem[] }>;
  addVocab(item: NewVocabItem): Promise<VocabItem>;
  deleteVocab(id: string): Promise<null>;
  reviewVocab(id: string, grade: Grade): Promise<VocabItem>;
  explainVocab(id: string): Promise<VocabItem>;

  getScenarios(): Promise<Scenario[]>;
  createRolePlay(scenarioId: string): Promise<Session>;
  getPlacementTest(): Promise<PlacementTest>;
  getPlacement(): Promise<{
    latest: PlacementResult | null;
    history: { level: Level; created_at: string }[];
  }>;
  submitPlacement(answers: Record<string, string>, lang?: ExplainLang): Promise<PlacementResult>;

  listSessions(): Promise<SessionListItem[]>;
  createSession(topicId: string): Promise<Session>;
  getSession(id: string): Promise<Session>;
  deleteSession(id: string): Promise<null>;
  hasTurns(id: string): Promise<{ has_turns: boolean }>;
  getLatestSession(): Promise<LatestSession | null>;
  endSession(id: string): Promise<null>;
  getReview(id: string, lang?: ExplainLang): Promise<SessionReview>;

  postTurn(
    sessionId: string,
    text: string,
    audio?: unknown,
    lang?: ExplainLang,
    typed?: boolean, // typed, not spoken: no pronunciation tips
  ): Promise<{
    user_message: Message;
    assistant_message: Message;
    goals_done?: number[];
  }>;
  transcribe(audio: unknown): Promise<{ text: string }>;
}

// Thrown by every call when the server answers with an error status.
// A network failure throws a plain error without `status`.
export interface ApiError extends Error {
  status?: number;
  /** Set on a 429 from the AI limits: which limit was reached. */
  limit?: 'minute' | 'day' | 'register' | 'login';
  /** With limit 'day': the plan whose budget ran out. */
  plan?: Plan;
}

/** True for a session token; false for an old Basic login saved before them. */
export function isSessionToken(token: unknown): boolean;
export function makeToken(username: string, password: string): string;

export function createApi<Audio = unknown>(options: {
  origin?: string;
  appendAudio?: (form: FormData, audio: Audio) => void;
  /** The learner's-language text for a 429 from the AI limits. */
  limitMessage?: (which: 'minute' | 'day' | 'dayFree' | 'register' | 'login') => string;
}): Api;
