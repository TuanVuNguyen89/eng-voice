// One number with a label under it ("5 · sentences today"), in a Panel.
import Panel from './Panel';
import { Txt } from './Text';

export default function Stat({
  value,
  label,
  tone = 'inkStrong',
}: {
  value: string | number;
  label: string;
  tone?: 'inkStrong' | 'blue' | 'flame';
}) {
  return (
    <Panel style={{ flex: 1, minWidth: 140 }} accessible accessibilityLabel={`${value} ${label}`}>
      <Txt weight="bold" tone={tone} style={{ fontSize: 28, lineHeight: 32, letterSpacing: -0.8 }}>
        {String(value)}
      </Txt>
      <Txt size="small" tone="mute">
        {label}
      </Txt>
    </Panel>
  );
}
