import { canRecord } from '../recording';
import { hasRecognition } from '../speech';
import Modal from './Modal';

const VOICE_INPUTS = [
  { value: 'auto', label: 'Auto' },
  { value: 'browser', label: 'Browser' },
  { value: 'server', label: 'Sao server' },
];

const VOICE_INPUT_NOTE = {
  browser: 'Your words appear while you speak. Recognised by your browser.',
  server: 'Works in every browser. Your words appear after you finish a sentence.',
};

const EXPLAIN_LANGS = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
];

const THEMES = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: '☀️ Light' },
  { value: 'dark', label: '🌙 Dark' },
];

export default function SettingsDialog({
  open,
  onClose,
  prefs,
  update,
  voices,
  config,
  username,
  onLogout,
  onDeleteAccount,
  voiceInput,
}) {
  const available = {
    auto: true,
    browser: hasRecognition(),
    server: Boolean(config?.stt_enabled) && canRecord(),
  };
  return (
    <Modal open={open} onClose={onClose} title="Settings">
      <section className="settings-section">
        <h3>Sao’s voice</h3>
        <select
          value={prefs.voiceName}
          onChange={(e) => update({ voiceName: e.target.value })}
          aria-label="Choose voice"
        >
          <option value="">Browser default voice</option>
          {voices.map((v) => (
            <option key={v.name} value={v.name}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
        <label className="field">
          Speed: {Number(prefs.rate).toFixed(2)}
          <input
            type="range"
            min="0.6"
            max="1.3"
            step="0.05"
            value={prefs.rate}
            onChange={(e) => update({ rate: Number(e.target.value) })}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.autoListen}
            onChange={(e) => update({ autoListen: e.target.checked })}
          />
          Listen automatically after Sao speaks
        </label>
      </section>

      <section className="settings-section">
        <h3>Voice input</h3>
        <div className="segments" role="group" aria-label="Speech recognition">
          {VOICE_INPUTS.map((v) => (
            <button
              key={v.value}
              type="button"
              aria-pressed={prefs.voiceInput === v.value}
              className={`segment ${prefs.voiceInput === v.value ? 'on' : ''}`}
              disabled={!available[v.value]}
              onClick={() => update({ voiceInput: v.value })}
            >
              {v.label}
            </button>
          ))}
        </div>
        <p className="muted">
          {voiceInput
            ? VOICE_INPUT_NOTE[voiceInput]
            : 'Voice input does not work in this browser. Use Chrome or Edge, or type instead.'}
        </p>
      </section>

      <section className="settings-section">
        <h3>Explanations</h3>
        <div className="segments" role="group" aria-label="Explanation language">
          {EXPLAIN_LANGS.map((l) => (
            <button
              key={l.value}
              type="button"
              lang={l.value}
              aria-pressed={prefs.explainLang === l.value}
              className={`segment ${prefs.explainLang === l.value ? 'on' : ''}`}
              onClick={() => update({ explainLang: l.value })}
            >
              {l.label}
            </button>
          ))}
        </div>
        <p className="muted">
          {prefs.explainLang === 'vi'
            ? 'Sao giải thích lỗi, mẹo phát âm và bài tổng kết bằng tiếng Việt. Cuộc trò chuyện vẫn bằng tiếng Anh.'
            : 'The language of corrections, pronunciation tips and reviews. You still talk with Sao in English.'}
        </p>
      </section>

      <section className="settings-section">
        <h3>Appearance</h3>
        <div className="segments" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={prefs.theme === t.value}
              className={`segment ${prefs.theme === t.value ? 'on' : ''}`}
              onClick={() => update({ theme: t.value })}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h3>Feedback</h3>
        <p className="muted">
          {config === null
            ? 'Checking...'
            : config.ai_enabled
              ? 'Sao checks your grammar and pronunciation.'
              : 'Sao is using scripted questions, no grading yet.'}
        </p>
      </section>

      <section className="settings-section account-row">
        <span className="muted">
          Signed in as <b>{username}</b>
        </span>
        <button type="button" className="ghost" onClick={onLogout}>
          Log out
        </button>
      </section>

      <section className="settings-section account-row">
        <span className="muted">
          Delete your account, conversations and recordings. <a href="/privacy">Privacy policy</a>
        </span>
        <button type="button" className="ghost danger" onClick={onDeleteAccount}>
          Delete account
        </button>
      </section>
    </Modal>
  );
}
