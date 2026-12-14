// The learner's own recording of a turn. Nothing is downloaded until Play is tapped, so a long
// conversation does not fetch every recording at once; once downloaded it stays in the cache.
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Icon, { type IconName } from '@/components/ui/Icon';
import { Txt } from '@/components/ui/Text';
import { downloadRecording } from '@/lib/recording';
import { stopSpeaking } from '@/lib/speech';
import { useTheme } from '@/lib/theme';

const clock = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function PlayButton({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: 32,
        paddingHorizontal: 10,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: pressed ? colors.surface2 : colors.surface,
      })}
    >
      <Icon name={icon} size="sm" color={colors.inkStrong} />
      <Txt size="small" weight="medium" tone="inkStrong">
        {label}
      </Txt>
    </Pressable>
  );
}

// A small line under a clip: its time, or why it cannot be played.
function Note({ children, bad }: { children: string; bad?: boolean }) {
  return (
    <Txt size="small" tone={bad ? 'red' : 'mute'}>
      {children}
    </Txt>
  );
}

function Player({ uri }: { uri: string }) {
  const { t } = useTranslation();
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  const started = useRef(false);

  // Start as soon as it is loaded: the learner already tapped ▶.
  useEffect(() => {
    if (status.isLoaded && !started.current) {
      started.current = true;
      stopSpeaking();
      player.play();
    }
  }, [status.isLoaded, player]);

  if (status.error) return <Note bad>{t('talk.recording.failed')}</Note>;
  if (!status.isLoaded) return <Note>{t('talk.loadingRecording')}</Note>;

  function toggle() {
    if (status.playing) return player.pause();
    stopSpeaking();
    if (status.didJustFinish || status.currentTime >= status.duration - 0.05) player.seekTo(0);
    player.play();
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <PlayButton
        icon={status.playing ? 'stop' : 'play'}
        label={status.playing ? t('talk.recording.pause') : t('talk.recording.play')}
        onPress={toggle}
      />
      <Note>{`${clock(status.currentTime)} / ${clock(status.duration)}`}</Note>
    </View>
  );
}

// Downloads the recording, then plays it.
function Loader({ url }: { url: string }) {
  const { t } = useTranslation();
  const [file, setFile] = useState<{ uri: string | null } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    downloadRecording(url)
      .then((uri) => !cancelled && setFile({ uri }))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) return <Note bad>{t('talk.recording.loadFailed', { error })}</Note>;
  if (!file) return <Note>{t('talk.loadingRecording')}</Note>;
  // Recordings made on the website before mid-2026 are WebM, which iPhones cannot play.
  if (!file.uri) return <Note bad>{t('talk.recording.webOnly')}</Note>;
  return <Player uri={file.uri} />;
}

export default function AudioClip({ url }: { url: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!open) {
    return <PlayButton icon="play" label={t('talk.recording.yours')} onPress={() => setOpen(true)} />;
  }
  return <Loader url={url} />;
}
