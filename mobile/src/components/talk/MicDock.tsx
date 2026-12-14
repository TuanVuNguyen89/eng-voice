// The controls under a conversation: a glass pill with Type · the big mic · Stop/Finish, a voice
// wave while listening, and one line of status (or the typing box). `level` (0-1) follows the mic.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, TextInput, View } from 'react-native';
import Mic from '@/components/learning/Mic';
import Icon, { type IconName } from '@/components/ui/Icon';
import { Txt } from '@/components/ui/Text';
import { fonts, shape, useTheme } from '@/lib/theme';

export type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';

const WAVE = [6, 12, 18, 22, 14, 8, 20, 22, 12, 7, 11, 18, 10, 6]; // bar heights

function Wave({ on, level }: { on: boolean; level: Animated.Value }) {
  const { colors } = useTheme();
  const scale = level.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1.65] });
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 24, opacity: on ? 1 : 0 }}
    >
      {WAVE.map((h, i) => (
        <Animated.View
          key={i}
          style={{
            width: 3,
            height: Math.min(h, 24 / 1.65),
            borderRadius: 2,
            backgroundColor: colors.blue,
            transform: [{ scaleY: scale }],
          }}
        />
      ))}
    </View>
  );
}

function DockButton({
  icon,
  label,
  on,
  disabled,
  hint,
  onPress,
}: {
  icon: IconName;
  label: string;
  on?: boolean;
  disabled?: boolean;
  hint?: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled, selected: on }}
      style={({ pressed }) => ({
        height: 44,
        minWidth: 44,
        paddingHorizontal: 14,
        borderRadius: 999,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: on || pressed ? colors.chipBg : 'transparent',
        opacity: disabled ? 0.45 : 1,
      })}
    >
      <Icon name={icon} color={colors.inkStrong} />
      <Txt size="small" weight="medium" tone="inkStrong">
        {label}
      </Txt>
    </Pressable>
  );
}

export default function MicDock({
  phase,
  level,
  status,
  statusIsError,
  canFinish,
  onMic,
  onStop,
  onFinish,
  onType,
}: {
  phase: Phase;
  level: Animated.Value;
  status: string;
  statusIsError: boolean;
  canFinish: boolean;
  onMic: () => void;
  onStop: () => void;
  onFinish: () => void;
  onType: (text: string) => void;
}) {
  const { t } = useTranslation();
  const { colors, dark } = useTheme();
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const active = phase === 'listening' || phase === 'speaking';
  const micLabel =
    phase === 'listening'
      ? t('talk.mic.send')
      : phase === 'speaking'
        ? t('talk.mic.cutIn')
        : t('talk.mic.start');

  function submit() {
    if (!typed.trim() || phase === 'thinking') return;
    onType(typed.trim());
    setTyped('');
  }

  return (
    <View style={{ alignItems: 'center', gap: 10, paddingTop: 6 }}>
      <Wave on={phase === 'listening'} level={level} />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          padding: 8,
          borderRadius: 999,
          backgroundColor: colors.glass,
          borderWidth: 1,
          borderColor: colors.glassLine,
          shadowColor: '#101828',
          shadowOpacity: dark ? 0 : 0.08,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 4 },
        }}
      >
        <DockButton icon="keyboard" label={t('talk.type')} on={typing} onPress={() => setTyping((v) => !v)} />
        <Mic
          state={phase === 'thinking' ? 'busy' : phase === 'listening' ? 'live' : 'idle'}
          level={level}
          icon={phase === 'listening' ? 'send' : 'mic'}
          label={micLabel}
          onPress={onMic}
        />
        {active ? (
          <DockButton icon="stop" label={t('talk.stop')} onPress={onStop} />
        ) : (
          <DockButton
            icon="check"
            label={t('talk.finish')}
            disabled={!canFinish}
            hint={canFinish ? undefined : t('talk.finishHint')}
            onPress={onFinish}
          />
        )}
      </View>

      {typing && (
        <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
          <TextInput
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={submit}
            placeholder={t('talk.typePlaceholder')}
            placeholderTextColor={colors.faint}
            accessibilityLabel={t('talk.typeLabel')}
            editable={phase !== 'thinking'}
            returnKeyType="send"
            submitBehavior="submit"
            keyboardAppearance={dark ? 'dark' : 'light'}
            autoFocus
            autoCorrect
            style={{
              flex: 1,
              height: shape.touch,
              paddingHorizontal: 16,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surface,
              color: colors.inkStrong,
              fontFamily: fonts.regular,
              fontSize: 16,
            }}
          />
          <Pressable
            onPress={submit}
            disabled={!typed.trim() || phase === 'thinking'}
            accessibilityRole="button"
            accessibilityLabel={t('talk.send')}
            style={({ pressed }) => ({
              width: shape.touch,
              height: shape.touch,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? colors.btnHover : colors.btn,
              opacity: !typed.trim() || phase === 'thinking' ? 0.45 : 1,
            })}
          >
            <Icon name="send" color={colors.btnInk} />
          </Pressable>
        </View>
      )}
      {(!typing || statusIsError) && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            minHeight: 26,
            maxWidth: '100%',
            paddingVertical: 3,
            paddingHorizontal: 12,
            borderRadius: statusIsError ? shape.radiusSm : 999,
            backgroundColor: statusIsError ? colors.redSoft : colors.glass,
          }}
        >
          <Txt size="small" weight="medium" tone={statusIsError ? 'red' : 'ink'} center>
            {status}
          </Txt>
        </View>
      )}
    </View>
  );
}
