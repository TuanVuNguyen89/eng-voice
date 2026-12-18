import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/ui/Button';
import Stat from '../../components/ui/Stat';
import AccountCard from '../settings/AccountCard';
import Devices from '../settings/Devices';
import { Row, Section } from '../settings/SetRow';
import '../settings/settings.css';

/**
 * The Profile screen (from the avatar's menu): who is signed in, their plan and today's AI use,
 * a few numbers (streak, sentences, level), and the account: password, devices, delete.
 * progress: from useProgress(); placement: { latest, history } of the level test.
 */
export default function ProfilePage({
  username,
  progress,
  placement,
  onTakeTest,
  onChangePassword,
  onDeleteAccount,
}) {
  const { t } = useTranslation();
  const data = progress.data;
  const level = placement?.latest?.level;

  return (
    <div className="screen-scroll">
      <div className="page page-narrow settings" data-stagger>
        {/* the name is in the account card just below: not twice */}
        <PageHeader title={t('profile.title')} accent={t('profile.accent')} />
        <AccountCard open username={username} />

        <div className="stats stats-3">
          <Stat value={data ? data.streak : '–'} label={t('profile.streak')} tone="flame" />
          <Stat value={data ? data.total_turns : '–'} label={t('profile.sentences')} />
          <Stat value={level || '–'} label={t('profile.level')} tone="blue" />
        </div>
        {!level && (
          <p className="profile-level">
            {t('profile.noLevel')}{' '}
            <Button variant="text" onClick={onTakeTest} aria-haspopup="dialog">
              {t('progress.findLevel')}
            </Button>
          </p>
        )}

        <Section title={t('settings.accountGroup')}>
          <Row
            icon="edit"
            tone="amber"
            title={t('account.changeTitle')}
            hint={t('account.passwordHint')}
            onClick={onChangePassword}
          />
          <Devices open />
        </Section>

        <Section>
          <Row
            icon="trash"
            danger
            title={t('settings.delete')}
            hint={t('settings.deleteHint')}
            onClick={onDeleteAccount}
          />
        </Section>
      </div>
    </div>
  );
}
