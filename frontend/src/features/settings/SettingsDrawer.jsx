import { useTranslation } from 'react-i18next';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import Segmented from '../../components/ui/Segmented';
import Toggle from '../../components/ui/Toggle';
import { LANGUAGES, resolveLanguage } from '../../i18n';
import { canRecord } from '../../lib/recording';
import { hasRecognition } from '../../lib/speech';
import AccountCard from './AccountCard';
import Devices from './Devices';
import { Row, Section } from './SetRow';
import VoicePicker from './VoicePicker';
import './settings.css';

const GOALS = [5, 10, 20]; // sentences a day

/**
 * Settings, sliding in from the right: the account at the top, then rounded groups of rows
 * (learning, Sao's voice, the app, the account), and deleting the account on its own at the end.
 * update(patch) saves a change at once. voiceInput: the recognizer in use (null: none works here).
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
  const languages = LANGUAGES.map((l) => ({ ...l, lang: l.value }));

  return (
    <Modal open={open} onClose={onClose} title={t('settings.title')} variant="drawer">
      <div className="settings">
        <AccountCard open={open} username={username} onLogout={onLogout} />

        <Section title={t('settings.learnGroup')}>
          <Row icon="target" tone="flame" title={t('settings.goal')} hint={t('settings.goalHint')}>
            <Segmented
              size="sm"
              label={t('settings.goal')}
              value={prefs.dailyGoal}
              onChange={(v) => update({ dailyGoal: v })}
              options={GOALS.map((n) => ({ value: n, label: String(n) }))}
            />
          </Row>
          <Row
            icon="translate"
            tone="green"
            title={t('settings.explain')}
            hint={t('settings.explainHint')}
            stack
          >
            <Segmented
              size="sm"
              label={t('settings.explain')}
              value={prefs.explainLang}
              onChange={(v) => update({ explainLang: v })}
              options={languages}
            />
          </Row>
          <Row icon="sparkle" tone="blue" title={t('settings.feedback')} hint={feedbackText(t, config)}>
            <span className={`set-status ${config?.ai_enabled ? 'on' : ''}`}>
              {config?.ai_enabled ? t('settings.on') : t('settings.off')}
            </span>
          </Row>
        </Section>

        <Section title={t('settings.voiceGroup')}>
          <VoicePicker
            voices={voices}
            value={prefs.voiceName}
            rate={prefs.rate}
            onChange={(voiceName) => update({ voiceName })}
          />
          <Row
            icon="play"
            tone="violet"
            title={t('settings.speed')}
            hint={`${Number(prefs.rate).toFixed(2)}×`}
            stack
          >
            <div className="speed">
              <span aria-hidden="true">{t('settings.slower')}</span>
              <input
                className="range"
                type="range"
                min="0.6"
                max="1.3"
                step="0.05"
                value={prefs.rate}
                aria-label={t('settings.speed')}
                aria-valuetext={`${Number(prefs.rate).toFixed(2)}×`}
                onChange={(e) => update({ rate: Number(e.target.value) })}
              />
              <span aria-hidden="true">{t('settings.faster')}</span>
            </div>
          </Row>
          <Row icon="mic" tone="red" title={t('settings.handsFree')} hint={t('settings.handsFreeHint')}>
            <Toggle
              checked={prefs.autoListen}
              onChange={(v) => update({ autoListen: v })}
              label={t('settings.handsFree')}
            />
          </Row>
          <Row
            icon="keyboard"
            tone="gray"
            title={t('settings.voiceInput')}
            hint={voiceInput ? t(`settings.voiceInputNote.${voiceInput}`) : t('voice.no-voice-input')}
            stack
          >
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
          </Row>
        </Section>

        <Section title={t('settings.appGroup')}>
          <Row icon="globe" tone="blue" title={t('settings.language')}>
            <Segmented
              size="sm"
              label={t('settings.language')}
              value={resolveLanguage(prefs.uiLang)}
              onChange={(v) => update({ uiLang: v })}
              options={languages}
            />
          </Row>
          <Row icon="moon" tone="violet" title={t('settings.theme')}>
            <Segmented
              size="sm"
              label={t('settings.theme')}
              value={prefs.theme}
              onChange={(v) => update({ theme: v })}
              options={['system', 'light', 'dark'].map((v) => ({
                value: v,
                label: t(`settings.themes.${v}`),
              }))}
            />
          </Row>
        </Section>

        <Section title={t('settings.accountGroup')}>
          <Row
            icon="edit"
            tone="amber"
            title={t('account.changeTitle')}
            hint={t('account.passwordHint')}
            onClick={onChangePassword}
          />
          <Devices open={open} />
          <Row
            icon="chat"
            tone="green"
            title={t('sendFeedback.row')}
            hint={t('sendFeedback.rowHint')}
            onClick={onFeedback}
          />
          <a className="set set-link press" href="/privacy">
            <span className="set-icon tone-gray" aria-hidden="true">
              <Icon name="eye" size="sm" />
            </span>
            <span className="set-text">{t('settings.privacy')}</span>
            <Icon name="right" size="sm" className="set-chev" />
          </a>
        </Section>

        <Section>
          <Row
            icon="trash"
            danger
            title={t('settings.delete')}
            hint={t('settings.deleteHint')}
            onClick={onDeleteAccount}
          />
        </Section>
      </div>
    </Modal>
  );
}

function feedbackText(t, config) {
  if (config === null) return t('settings.checking');
  return config.ai_enabled ? t('settings.aiOn') : t('settings.aiOff');
}
