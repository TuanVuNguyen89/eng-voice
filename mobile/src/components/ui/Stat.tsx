// One number with a label under it ("5 · sentences today"), in a Panel.
import Panel from './Panel';
import { Txt } from './Text';

export default function Stat({
  value,
  label,
  tone = 'inkStrong',
  compact = false,
}: {
  value: string | number;
  label: string;
  tone?: 'inkStrong' | 'blue' | 'flame';
  compact?: boolean; // three in a row on a phone
}) {
  const size = compact ? 22 : 28;
  return (
    <Panel
      style={[{ flex: 1, minWidth: compact ? 0 : 140 }, compact && { padding: 12 }]}
      accessible
      accessibilityLabel={`${value} ${label}`}
    >
      <Txt
        weight="bold"
        tone={tone}
        style={{ fontSize: size, lineHeight: size + 4, letterSpacing: -size * 0.03 }}
      >
        {String(value)}
      </Txt>
      <Txt size="small" tone="mute">
        {label}
      </Txt>
    </Panel>
  );
}
