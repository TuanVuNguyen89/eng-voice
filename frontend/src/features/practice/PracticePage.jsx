import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Scene from '../../components/brand/Scene';
import Segmented from '../../components/ui/Segmented';
import MistakeDrills from './MistakeDrills';
import SentencePractice from './SentencePractice';
import SoundPairs from './SoundPairs';
import './practice.css';

const MODES = ['sentences', 'mistakes', 'pairs'];

/**
 * The Practice screen: read one sentence at a time and let Sao check it. Three kinds:
 * the topic's sentences, the learner's own mistakes, and sounds that are easy to confuse.
 * explainLang: the language of the tips ('vi' or 'en').
 */
export default function PracticePage({
  topic,
  voiceInput,
  explainLang,
  mastered,
  onMastered,
  suggestedLevel,
  onPickTopic,
  onTakeTest,
}) {
  const { t } = useTranslation();
  const [mode, setMode] = useState('sentences');
  const [cheer, setCheer] = useState(false); // Sao is happy after a perfect reading

  return (
    <>
      <Scene sao={{ x: 76, y: 14, size: 92 }} say={t('practice.yourTurn')} mood={cheer ? 'happy' : 'idle'} />
      <div className="screen-scroll">
        <div className="focus center">
          <Segmented
            tabs
            id="practice-mode"
            label={t('practice.kind')}
            value={mode}
            onChange={setMode}
            options={MODES.map((m) => ({ value: m, label: t(`practice.mode.${m}`) }))}
          />
          <div
            id="practice-mode-panel"
            role="tabpanel"
            aria-labelledby={`practice-mode-${mode}`}
            className="focus-panel"
          >
            {mode === 'sentences' && (
              <SentencePractice
                topic={topic}
                voiceInput={voiceInput}
                explainLang={explainLang}
                mastered={mastered}
                onMastered={onMastered}
                suggestedLevel={suggestedLevel}
                onPickTopic={onPickTopic}
                onTakeTest={onTakeTest}
                onScore={(s) => setCheer(s === 100)}
              />
            )}
            {mode === 'mistakes' && (
              <MistakeDrills voiceInput={voiceInput} onScore={(s) => setCheer(s === 100)} />
            )}
            {mode === 'pairs' && (
              <SoundPairs
                voiceInput={voiceInput}
                explainLang={explainLang}
                onScore={(s) => setCheer(s === 100)}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
