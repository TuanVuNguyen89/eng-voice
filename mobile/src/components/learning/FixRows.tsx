// The lines of Sao's feedback and reviews, each with Listen and Save: a correction (said → better,
// why), a word to pronounce (with a tip), and a useful phrase (with its meaning).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Icon from '@/components/ui/Icon';
import { Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import ListenButton from './ListenButton';
import SaveButton from './SaveButton';

function Row({ bar, children, note }: { bar: string; children: ReactNode; note?: string }) {
  return (
    <View style={{ borderLeftWidth: 2, borderLeftColor: bar, paddingLeft: 10, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>{children}</View>
      {note ? (
        <Txt size="small" tone="mute">
          {note}
        </Txt>
      ) : null}
    </View>
  );
}

export function CorrectionRow({ said, better, why }: { said: string; better: string; why?: string }) {
  const { colors } = useTheme();
  return (
    <Row bar={colors.red} note={why}>
      <Txt tone="red" style={{ textDecorationLine: 'line-through' }}>
        {said}
      </Txt>
      <Icon name="arrow" size="sm" color={colors.faint} />
      <Txt weight="semibold" tone="green">
        {better}
      </Txt>
      <ListenButton text={better} />
      <SaveButton kind="fix" text={better} prompt={said} note={why} />
    </Row>
  );
}

export function WordRow({ word, tip }: { word: string; tip: string }) {
  const { colors } = useTheme();
  return (
    <Row bar={colors.amber} note={tip}>
      <Txt weight="semibold" tone="inkStrong">
        {word}
      </Txt>
      <ListenButton text={word} />
      <SaveButton kind="word" text={word} prompt={tip} />
    </Row>
  );
}

export function PhraseRow({ phrase, meaning }: { phrase: string; meaning: string }) {
  const { colors } = useTheme();
  return (
    <Row bar={colors.blue} note={meaning}>
      <Txt weight="semibold" tone="inkStrong">
        {phrase}
      </Txt>
      <ListenButton text={phrase} />
      <SaveButton kind="phrase" text={phrase} prompt={meaning} />
    </Row>
  );
}
