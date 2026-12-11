// The learner's own recording of a turn. Nothing is downloaded until ▶ is tapped, so a long
// conversation does not fetch every recording at once; once downloaded it stays in the cache.
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Body } from '@/components/ui';
import { downloadRecording } from '@/recording';
import { stopSpeaking } from '@/speech';
import { fonts, shape, useTheme } from '@/theme';

const clock = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function PlayButton({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: shape.touch - 8,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 2,
        borderColor: colors.line,
        backgroundColor: pressed ? colors.sun : colors.surface,
      })}
    >
      <Text style={{ fontSize: 13, color: colors.ink }}>{icon}</Text>
      <Text style={{ fontFamily: fonts.display, fontSize: 14, color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}

// A small note under a clip that cannot be played: readable on any bubble color.
function Note({ children, bad }: { children: string; bad?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 4,
        backgroundColor: bad ? colors.badBg : colors.surface,
      }}
    >
      <Body tone={bad ? 'bad' : 'muted'} style={{ fontSize: 14 }}>
        {children}
      </Body>
    </View>
  );
}

function Player({ uri }: { uri: string }) {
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

  if (status.error) return <Note bad>This recording could not be played.</Note>;
  if (!status.isLoaded) return <Note>Loading recording...</Note>;

  function toggle() {
    if (status.playing) return player.pause();
    stopSpeaking();
    if (status.didJustFinish || status.currentTime >= status.duration - 0.05) player.seekTo(0);
    player.play();
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <PlayButton
        icon={status.playing ? '⏸' : '▶'}
        label={status.playing ? 'Pause' : 'Play again'}
        onPress={toggle}
      />
      <Note>{`${clock(status.currentTime)} / ${clock(status.duration)}`}</Note>
    </View>
  );
}

// Downloads the recording, then plays it.
function Loader({ url }: { url: string }) {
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

  if (error) return <Note bad>{`Could not load the recording: ${error}`}</Note>;
  if (!file) return <Note>Loading recording...</Note>;
  // Recordings made on the website before mid-2026 are WebM, which iPhones cannot play.
  if (!file.uri) return <Note bad>Recorded on the website in a format iPhones cannot play.</Note>;
  return <Player uri={file.uri} />;
}

export default function AudioClip({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  if (!open) return <PlayButton icon="▶" label="Your recording" onPress={() => setOpen(true)} />;
  return <Loader url={url} />;
}
