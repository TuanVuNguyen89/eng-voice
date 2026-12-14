// A bottom sheet: slides up over a dimmed screen, with a title and a close button.
// Used for dialogs, pickers and confirmations; the back button and a tap outside close it.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { shape, useTheme } from '@/lib/theme';
import Button from './Button';
import { Txt } from './Text';

export default function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  dismissable = true,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /** Buttons pinned under the scrolling content. */
  footer?: ReactNode;
  /** False while something is being saved: no closing by tapping outside. */
  dismissable?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const close = () => {
    if (dismissable) onClose();
  };
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable
          style={{ flex: 1, backgroundColor: colors.overlay }}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: '88%',
            backgroundColor: colors.surface,
            borderTopLeftRadius: shape.radiusLg,
            borderTopRightRadius: shape.radiusLg,
            paddingBottom: Math.max(insets.bottom, 16),
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.line }} />
          </View>
          {title ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingLeft: 20,
                paddingRight: 10,
                paddingTop: 6,
              }}
            >
              <Txt
                size="heading"
                weight="semibold"
                tone="inkStrong"
                style={{ flex: 1 }}
                accessibilityRole="header"
              >
                {title}
              </Txt>
              {dismissable && (
                <Button variant="text" icon="x" iconOnly title={t('common.close')} onPress={onClose} />
              )}
            </View>
          ) : null}
          <ScrollView
            contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 14 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingHorizontal: 20, gap: 10 }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
