import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchAudioUrl } from '../../lib/api';

/** The learner's own recording of a turn, fetched with auth and played from a blob URL. */
export default function AudioClip({ url }) {
  const { t } = useTranslation();
  const [src, setSrc] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;
    fetchAudioUrl(url)
      .then((u) => {
        if (cancelled) {
          URL.revokeObjectURL(u);
          return;
        }
        objectUrl = u;
        setSrc(u);
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  if (error) return <small className="err-text">{error}</small>;
  if (!src) return <small className="muted">{t('talk.loadingRecording')}</small>;
  // The learner's own voice next to its transcript, so it needs no caption track.
  // Older recordings are WebM, which Safari cannot play: say so instead of a dead player.
  return (
    // eslint-disable-next-line jsx-a11y/media-has-caption
    <audio controls src={src} className="rec" onError={() => setError(t('talk.recordingUnsupported'))} />
  );
}
