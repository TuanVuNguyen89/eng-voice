import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Segmented from '../../components/ui/Segmented';
import Toggle from '../../components/ui/Toggle';
import { LANGUAGES, resolveLanguage } from '../../i18n';
import { canRecord } from '../../lib/recording';
import { hasRecognition } from '../../lib/speech';
import Devices from './Devices';
import PlanUsage from './PlanUsage';
import VoicePicker from './VoicePicker';
import './settings.css';

const GOALS = [5, 10, 20]; // sentences a day
/**
 * Settings, sliding in from the right: Sao's voice, voice input, language, explanations, theme,
 * the account. update(patch) saves a change at once.
 * voiceInput: the recognizer in use (null: none works here).
 */
export default function SettingsDrawer({
  open,
  onClose,
  prefs,
  update,
  voices,
  config,
  username,
  voiceInput,
  onLogout,
  onDeleteAccount,
  onFeedback,
  onChangePassword,
}) {
  const { t } = useTranslation();
  const available = {
    auto: true,
    browser: hasRecognition(),
    server: Boolean(config?.stt_enabled) && canRecord(),
  };
  const feedback =
    config === null ? t('settings.checking') : config.ai_enabled ? t('settings.aiOn') : t('settings.aiOff');

  return (
    <Modal open={open} onClose={onClose} title={t('settings.title')} variant="drawer">
      <h3 className="set-group">{t('settings.voiceGroup')}</h3>
      <VoicePicker
        voices={voices}
        value={prefs.voiceName}
        rate={prefs.rate}
        onChange={(voiceName) => update({ voiceName })}
      />
      <label className="set">
        <span className="set-text">
          {t('settings.speed')}
          <small>{Number(prefs.rate).toFixed(2)}×</small>
        </span>
        <input
          className="range"
          type="range"
          min="0.6"
          max="1.3"
          step="0.05"
          value={prefs.rate}
          onChange={(e) => update({ rate: Number(e.target.value) })}
        />
      </label>
      <div className="set">
        <span className="set-text">
          {t('settings.handsFree')}
          <small>{t('settings.handsFreeHint')}</small>
        </span>
        <Toggle
          checked={prefs.autoListen}
          onChange={(v) => update({ autoListen: v })}
          label={t('settings.handsFree')}
        />
      </div>
      <div className="set set-stack">
        <span className="set-text">
          {t('settings.voiceInput')}
          <small>{voiceInput ? t(`settings.voiceInputNote.${voiceInput}`) : t('voice.no-voice-input')}</small>
        </span>
        <Segmented
          size="sm"
          label={t('settings.voiceInput')}
          value={prefs.voiceInput}
          onChange={(v) => update({ voiceInput: v })}
          options={['auto', 'browser', 'server'].map((v) => ({
            value: v,
            label: t(`settings.voiceInputs.${v}`),
            disabled: !available[v],
          }))}
        />
      </div>

      <h3 className="set-group">{t('settings.appGroup')}</h3>
      <div className="set">
        <span className="set-text">{t('settings.language')}</span>
        <Segmented
          size="sm"
          label={t('settings.language')}
          value={resolveLanguage(prefs.uiLang)}
          onChange={(v) => update({ uiLang: v })}
          options={LANGUAGES.map((l) => ({ ...l, lang: l.value }))}
        />
      </div>
      <div className="set set-stack">
        <span className="set-text">
          {t('settings.explain')}
          <small>{t('settings.explainHint')}</small>
        </span>
        <Segmented
          size="sm"
          label={t('settings.explain')}
          value={prefs.explainLang}
          onChange={(v) => update({ explainLang: v })}
          options={LANGUAGES.map((l) => ({ ...l, lang: l.value }))}
        />
      </div>
      <div className="set">
        <span className="set-text">
          {t('settings.goal')}
          <small>{t('settings.goalHint')}</small>
        </span>
        <Segmented
          size="sm"
          label={t('settings.goal')}
          value={prefs.dailyGoal}
          onChange={(v) => update({ dailyGoal: v })}
          options={GOALS.map((n) => ({ value: n, label: String(n) }))}
        />
      </div>
      <div className="set">
        <span className="set-text">{t('settings.theme')}</span>
        <Segmented
          size="sm"
          label={t('settings.theme')}
          value={prefs.theme}
          onChange={(v) => update({ theme: v })}
          options={['system', 'light', 'dark'].map((v) => ({ value: v, label: t(`settings.themes.${v}`) }))}
        />
      </div>
      <div className="set">
        <span className="set-text">
          {t('settings.feedback')}
          <small>{feedback}</small>
        </span>
      </div>

      <div className="set">
        <span className="set-text">
          {t('sendFeedback.row')}
          <small>{t('sendFeedback.rowHint')}</small>
        </span>
        <Button variant="ghost" icon="chat" onClick={onFeedback}>
          {t('sendFeedback.open')}
        </Button>
      </div>

      <h3 className="set-group">{t('settings.accountGroup')}</h3>
      <div className="set">
        <span className="set-text">{username}</span>
        <Button variant="ghost" icon="logout" onClick={onLogout}>
          {t('settings.logout')}
        </Button>
      </div>
      <PlanUsage open={open} />
      <div className="set">
        <span className="set-text">
          {t('account.password')}
          <small>{t('account.passwordHint')}</small>
        </span>
        <Button variant="ghost" icon="edit" onClick={onChangePassword}>
          {t('account.change')}
        </Button>
      </div>
      <Devices open={open} />
      <div className="set">
        <span className="set-text">
          <button type="button" className="danger-link" onClick={onDeleteAccount}>
            {t('settings.delete')}
          </button>
          <small>
            {t('settings.deleteHint')} <a href="/privacy">{t('settings.privacy')}</a>
          </small>
        </span>
      </div>
    </Modal>
  );
}
