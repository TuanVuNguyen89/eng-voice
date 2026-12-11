// A number picked with − and + buttons, e.g. Sao's speaking speed or the reminder time.
// Screen readers treat it as one adjustable control: swipe up or down to change it.
import { View } from 'react-native';
import Button from './Button';
import { Txt } from './Text';

export default function Stepper({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
  lessLabel,
  moreLabel,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  lessLabel: string; // what − and + say to screen readers
  moreLabel: string;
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
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <Button
        variant="ghost"
        icon="left"
        iconOnly
        title={lessLabel}
        onPress={() => change(-step)}
        disabled={value <= min}
      />
      <Txt weight="semibold" tone="inkStrong" style={{ minWidth: 64, textAlign: 'center' }}>
        {format(value)}
      </Txt>
      <Button
        variant="ghost"
        icon="right"
        iconOnly
        title={moreLabel}
        onPress={() => change(step)}
        disabled={value >= max}
      />
    </View>
  );
}
