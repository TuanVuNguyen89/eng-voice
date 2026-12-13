import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Logo from '../../components/brand/Logo';
import Scene from '../../components/brand/Scene';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Segmented from '../../components/ui/Segmented';
import { LANGUAGES, setLanguage } from '../../i18n';
import { register, setToken, signIn } from '../../lib/api';
import { deviceLabel } from '../../lib/device';
import { loadPrefs, loadRemember, savePrefs, saveRemember } from '../../lib/storage';
import './auth.css';

/** Log in or create an account, on the meadow. onAuthed({ username, token }, remember). */
export default function LoginPage({ onAuthed }) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState('login'); // login | register
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(loadRemember);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function changeLanguage(lang) {
    savePrefs({ ...loadPrefs(), uiLang: lang });
    setLanguage(lang);
  }

  async function submit(e) {
    e.preventDefault();
    const name = username.trim();
    if (!name || !password) return setError(t('auth.needBoth'));
    if (mode === 'register' && password.length < 6) return setError(t('auth.shortPassword'));
    setError('');
    setBusy(true);
    try {
      setToken(null);
      const s =
        mode === 'register'
          ? await register(name, password, deviceLabel())
          : await signIn(name, password, deviceLabel());
      setToken(s.token);
      saveRemember(remember);
      onAuthed({ username: s.username, token: s.token }, remember);
    } catch (err) {
      setToken(null);
      setError(err.message);
      setBusy(false);
    }
    return undefined;
  }

  const registering = mode === 'register';
  return (
    <div className="login">
      <Scene height="low" />
      <header className="login-top">
        <Logo />
        <Segmented
          size="sm"
          label={t('settings.language')}
          value={i18n.language}
          onChange={changeLanguage}
          options={LANGUAGES.map((l) => ({ value: l.value, label: l.value.toUpperCase(), lang: l.value }))}
        />
      </header>
      <main className="login-body center" data-stagger>
        <Badge withSao>{t('auth.badge')}</Badge>
        <h1 className="h1">
          {t('auth.title')}
          <em>{t('auth.accent')}</em>
        </h1>
        <form className="login-form panel" onSubmit={submit}>
          <h2 className="sr-only">{registering ? t('auth.createAccount') : t('auth.login')}</h2>
          <label className="field">
            {t('auth.username')}
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label className="field">
            {t('auth.password')}
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={registering ? 'new-password' : 'current-password'}
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            {t('auth.remember')}
          </label>
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? t('auth.working') : registering ? t('auth.signUp') : t('auth.login')}
          </Button>
          <p className="login-foot">
            {registering ? t('auth.haveAccount') : t('auth.newHere')}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(registering ? 'login' : 'register');
                setError('');
              }}
            >
              {registering ? t('auth.login') : t('auth.createAccount')}
            </button>
          </p>
          <p className="login-foot">
            <a href="/privacy">{t('settings.privacy')}</a>
          </p>
        </form>
      </main>
    </div>
  );
}
