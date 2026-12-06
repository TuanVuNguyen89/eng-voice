import { useEffect, useRef } from 'react';

// Shows how loud the learner is: while a mic stream is attached, the element's CSS variable
// `--level` follows the voice from 0 (silent) to 1 (loud). The styles turn it into a ring.
// Returns { attach(stream), detach() }. It is decoration only: if audio analysis is not
// available it does nothing.
export function useMicLevel(elementRef) {
  const meterRef = useRef(null); // { ctx, frame } while running

  function setLevel(level) {
    if (elementRef.current) elementRef.current.style.setProperty('--level', level);
  }

  function detach() {
    const meter = meterRef.current;
    meterRef.current = null;
    if (meter) {
      cancelAnimationFrame(meter.frame);
      meter.ctx.close().catch(() => {});
    }
    setLevel('0');
  }

  function attach(stream) {
    detach();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const meter = { ctx, frame: 0 };
      const tick = () => {
        analyser.getByteTimeDomainData(samples);
        setLevel(rootMeanSquare(samples).toFixed(2));
        meter.frame = requestAnimationFrame(tick);
      };
      tick();
      meterRef.current = meter;
    } catch {
      /* no meter: the mic still works */
    }
  }

  useEffect(() => detach, []); // eslint-disable-line react-hooks/exhaustive-deps -- stop on unmount only

  return { attach, detach };
}

// Loudness of 8-bit audio samples (128 = silence), scaled so normal speech fills most of 0..1.
function rootMeanSquare(samples) {
  let sum = 0;
  for (const s of samples) {
    const v = (s - 128) / 128;
    sum += v * v;
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 4);
}
