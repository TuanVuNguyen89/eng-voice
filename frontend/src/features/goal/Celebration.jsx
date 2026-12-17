import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Mascot from '../../components/brand/Mascot';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import './celebration.css';

const PIECES = 18;
const COLORS = ['var(--blue)', 'var(--green)', 'var(--flame)', '#f5c542', '#e86a92'];

/**
 * The moment today's goal is reached: a card at the top with happy Sao, the count and the streak,
 * and a little confetti. It does not take focus, so talking carries on; it closes by itself.
 * done: { count, streak } or null.
 */
export default function Celebration({ done, onClose }) {
  const { t } = useTranslation();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => closeRef.current(), 6000);
    return () => clearTimeout(timer);
  }, [done]);

  if (!done) return null;
  return (
    <div className="celebrate" role="status">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: PIECES }, (_, i) => (
          <i
            key={i}
            style={{
              '--x': `${((i * 37) % 100) - 50}vw`,
              '--r': `${(i * 83) % 360}deg`,
              '--d': `${(i % 6) * 0.07}s`,
              background: COLORS[i % COLORS.length],
            }}
          />
        ))}
      </div>
      <div className="celebrate-card panel">
        <Mascot mood="happy" size={52} decorative />
        <div className="celebrate-text">
          <b>{t('celebrate.title')}</b>
          <span>{t('celebrate.body', { count: done.count })}</span>
          {done.streak > 0 && (
            <span className="celebrate-streak">
              <Icon name="flame" size="sm" />
              {t('celebrate.streak', { count: done.streak })}
            </span>
          )}
        </div>
        <Button variant="ghost" onClick={onClose}>
          {t('celebrate.close')}
        </Button>
      </div>
    </div>
  );
}
