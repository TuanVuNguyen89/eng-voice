import { useTranslation } from 'react-i18next';
import Button from './Button';

/** A failed load: says what could not be loaded and offers to try again. */
export default function LoadError({ what, message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div className="load-error panel" role="alert">
      <span>{t('common.loadError', { what, message: message || '' })}</span>
      <Button variant="ghost" icon="refresh" onClick={onRetry}>
        {t('common.tryAgain')}
      </Button>
    </div>
  );
}
