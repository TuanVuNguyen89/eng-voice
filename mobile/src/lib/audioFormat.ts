// Which audio format a recording is in, from its first bytes. The server stores whatever the
// recorder made: WAV from this app, AAC/MP4 from the website since mid-2026, WebM before that.

export type AudioFormat = 'wav' | 'm4a' | 'webm' | 'unknown';

export function sniffAudio(head: Uint8Array): AudioFormat {
  const ascii = (from: number, to: number) => String.fromCharCode(...head.subarray(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'wav';
  if (ascii(4, 8) === 'ftyp') return 'm4a';
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return 'webm';
  return 'unknown';
}

/** iPhones cannot play WebM; Android can. */
export const playableOn = (format: AudioFormat, os: string) => format !== 'webm' || os !== 'ios';
