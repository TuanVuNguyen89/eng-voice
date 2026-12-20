import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/ui/Icon';
import { defaultVoice, speak } from '../../lib/speech';

// "Daniel (en-GB)" and "Microsoft Aria Online (Natural) - English (United States)" → the name alone.
const shortName = (name) =>
  name
    .split(' - ')[0]
    .replace(/\s*\(.*\)\s*$/, '')
    .trim() || name;

// The region of a voice's language ("en-GB" → "United Kingdom" / "Vương quốc Anh"), else the code.
function regionName(lang, uiLang) {
  const region = lang.replace('_', '-').split('-')[1]?.toUpperCase();
  if (!region) return lang;
  try {
    return new Intl.DisplayNames([uiLang], { type: 'region' }).of(region) || region;
  } catch {
    return region;
  }
}

/**
 * Sao's voice, in the Settings drawer: a row showing the chosen voice that opens a list of the
 * browser's English voices grouped by accent. Picking one saves it and says a sample with it.
 * voices: SpeechSynthesisVoice[] from englishVoices(); value: a voice name, '' for the default.
 */
export default function VoicePicker({ voices, value, rate, onChange }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const listId = useId();
  const uiLang = i18n.resolvedLanguage || 'en';

  const groups = useMemo(() => {
    const byRegion = new Map();
    for (const v of voices) {
      const region = regionName(v.lang, uiLang);
      if (!byRegion.has(region)) byRegion.set(region, []);
      byRegion.get(region).push(v);
    }
    return [...byRegion.entries()];
  }, [voices, uiLang]);

  const current = voices.find((v) => v.name === value);
  const auto = defaultVoice(voices); // the voice "Automatic" speaks with
  const summary = value
    ? `${shortName(value)}${current ? ` · ${regionName(current.lang, uiLang)}` : ''}`
    : `${t('settings.defaultVoice')}${auto ? ` · ${shortName(auto.name)}` : ''}`;

  function pick(name) {
    onChange(name);
    speak(t('settings.trySample'), { voiceName: name, rate });
  }

  const option = (name, label, hint, region) => (
    <label key={name || 'default'} className={`voice-opt${value === name ? ' on' : ''}`}>
      <input type="radio" name={listId} checked={value === name} onChange={() => pick(name)} />
      <span className="voice-dot" aria-hidden="true" />
      <span className="voice-name">
        {label}
        {hint && <small>{hint}</small>}
        {region && <span className="sr-only">, {region}</span>}
      </span>
      <Icon name="volume" size="sm" className="voice-play" />
    </label>
  );

  return (
    <div className="set set-stack voice">
      <div className="set-head">
        <span className="set-icon tone-violet" aria-hidden="true">
          <Icon name="volume" size="sm" />
        </span>
        <span className="set-text" id={`${listId}-label`}>
          {t('settings.voice')}
        </span>
        <button
          type="button"
          className="voice-current"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="voice-current-text">{summary}</span>
          <Icon name="down" size="sm" className="voice-chev" />
        </button>
      </div>
      {open && (
        <div className="voice-list" id={listId} role="radiogroup" aria-labelledby={`${listId}-label`}>
          {option('', t('settings.defaultVoice'), auto ? shortName(auto.name) : '')}
          {groups.map(([region, list]) => (
            <div key={region} className="voice-group" role="presentation">
              <p className="voice-region" aria-hidden="true">
                {region}
              </p>
              {list.map((v) =>
                option(v.name, shortName(v.name), v.localService ? '' : t('settings.online'), region),
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
