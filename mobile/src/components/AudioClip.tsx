// The learner's own recording of a turn. Nothing is downloaded until ▶ is tapped, so a long
// conversation does not fetch every recording at once.
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '@/api';
import { Body } from '@/components/ui';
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

function Player({ url }: { url: string }) {
  const player = useAudioPlayer({ uri: api.absoluteUrl(url), headers: api.authHeaders() });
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

  if (status.error) {
    // Recordings made in a web browser before mid-2026 are WebM, which iPhones cannot play.
    return (
      <Body tone="bad" style={{ fontSize: 14 }}>
        This recording cannot play on this phone. It plays on the website.
      </Body>
    );
  }
  if (!status.isLoaded) {
    return (
      <Body tone="muted" style={{ fontSize: 14 }}>
        Loading recording...
      </Body>
    );
  }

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
      <Body tone="muted" style={{ fontSize: 13 }} accessibilityLabel="Playback position">
        {clock(status.currentTime)} / {clock(status.duration)}
      </Body>
    </View>
  );
}

export default function AudioClip({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  if (!open) return <PlayButton icon="▶" label="Your recording" onPress={() => setOpen(true)} />;
  return <Player url={url} />;
}
