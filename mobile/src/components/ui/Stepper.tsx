// A number picked with − and + buttons (the web uses a range slider), e.g. Sao's speaking speed.
// Screen readers treat it as one adjustable control: swipe up or down to change it.
import { View } from 'react-native';
import { Body, Button } from '@/components/ui';

export default function Stepper({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
  lessLabel = 'Less',
  moreLabel = 'More',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  lessLabel?: string; // what − and + say to screen readers
  moreLabel?: string;
}) {
  // Rounded to the step, so 0.95 + 0.05 is exactly 1.
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const change = (delta: number) => onChange(Number(clamp(value + delta).toFixed(2)));
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => change(e.nativeEvent.actionName === 'increment' ? step : -step)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
    >
      <Button
        label="−"
        accessibilityLabel={lessLabel}
        onPress={() => change(-step)}
        disabled={value <= min}
      />
      <Body bold style={{ minWidth: 64, textAlign: 'center' }}>
        {format(value)}
      </Body>
      <Button label="+" accessibilityLabel={moreLabel} onPress={() => change(step)} disabled={value >= max} />
    </View>
  );
}
