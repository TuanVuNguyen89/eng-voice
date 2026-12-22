import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { changePassword } from '../../lib/api';

const EMPTY = { current: '', next: '', again: '' };

/** Settings → Password → Change: a new password; the server signs every other device out. */
export default function ChangePasswordDialog({ open, onClose, username }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState({ busy: false, done: null, error: '' });
  const firstRef = useRef(null);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setState({ busy: false, done: null, error: '' });
    }
  }, [open]);

  const nextId = useId();
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    if (state.busy) return;
    let error = '';
    if (form.next.length < 6) error = t('account.short');
    else if (form.next !== form.again) error = t('account.mismatch');
    else if (form.next === form.current) error = t('account.same');
    if (error) return setState({ busy: false, done: null, error });
    setState({ busy: true, done: null, error: '' });
    try {
      const r = await changePassword(form.current, form.next);
      setState({ busy: false, done: r, error: '' });
    } catch (err) {
      const message =
        err.status === 401 ? t('account.wrongCurrent') : err.limit ? err.message : t('account.failed');
      setState({ busy: false, done: null, error: message });
    }
    return undefined;
  }

  return (
    <Modal open={open} onClose={onClose} title={t('account.changeTitle')} initialFocus={firstRef}>
      {state.done ? (
        <>
          <p role="status">
            {t('account.changed')}{' '}
            {state.done.ended > 0 && t('account.changedOthers', { count: state.done.ended })}
          </p>
          <div className="modal-actions">
            <Button onClick={onClose}>{t('account.close')}</Button>
          </div>
        </>
      ) : (
        <form className="password-form" onSubmit={save}>
          {/* Lets password managers know which account the new password is for. */}
          <input type="text" name="username" value={username} autoComplete="username" readOnly hidden />
          <label className="field">
            {t('account.current')}
            <input
              ref={firstRef}
              className="input"
              type="password"
              value={form.current}
              onChange={set('current')}
              autoComplete="current-password"
              required
            />
          </label>
          {/* the rule sits outside the label, so the field's name stays "New password" */}
          <div className="field">
            <label htmlFor={nextId}>{t('account.new')}</label>
            <input
              id={nextId}
              className="input"
              type="password"
              value={form.next}
              onChange={set('next')}
              autoComplete="new-password"
              required
              aria-describedby={`${nextId}-rule`}
            />
            <small className="field-hint" id={`${nextId}-rule`}>
              {t('auth.passwordRule')}
            </small>
          </div>
          <label className="field">
            {t('account.confirm')}
            <input
              className="input"
              type="password"
              value={form.again}
              onChange={set('again')}
              autoComplete="new-password"
              required
            />
          </label>
          {state.error && (
            <p className="notice" role="alert">
              {state.error}
            </p>
          )}
          <div className="modal-actions">
            <Button variant="ghost" onClick={onClose}>
              {t('account.cancel')}
            </Button>
            <Button type="submit" disabled={state.busy || !form.current || !form.next || !form.again}>
              {state.busy ? t('account.saving') : t('account.save')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
