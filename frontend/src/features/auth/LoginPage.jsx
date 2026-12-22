import { useId, useState } from 'react';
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

const USERNAME = /^[A-Za-z0-9_.-]{3,32}$/; // the server's rule

/** The learner's-language text for a failed log in or sign up. */
function authError(t, err, registering) {
  if (!err.status) return t('auth.offline'); // no answer at all: offline or the server is down
  if (err.status === 401) return t('auth.wrong');
  if (err.status === 409) return t('auth.taken');
  if (err.status === 400 && registering) return t('auth.badUsername');
  return err.message; // 429 limits come translated already
}

/** Log in or create an account, on the meadow. onAuthed({ username, token }, remember). */
export default function LoginPage({ onAuthed }) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState('login'); // login | register
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(loadRemember);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const formId = useId();

  function changeLanguage(lang) {
    savePrefs({ ...loadPrefs(), uiLang: lang });
    setLanguage(lang);
  }

  async function submit(e) {
    e.preventDefault();
    const name = username.trim();
    if (!name || !password) return setError(t('auth.needBoth'));
    if (mode === 'register' && !USERNAME.test(name)) return setError(t('auth.badUsername'));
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
      setError(authError(t, err, mode === 'register'));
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
        <form
          className="login-form panel"
          onSubmit={submit}
          id={`${formId}-panel`}
          role="tabpanel"
          aria-labelledby={`${formId}-${mode}`}
        >
          <Segmented
            tabs
            id={formId}
            label={t('auth.mode')}
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError('');
            }}
            options={[
              { value: 'login', label: t('auth.login') },
              { value: 'register', label: t('auth.createAccount') },
            ]}
          />
          {/* hints sit outside the labels, so the fields keep their plain names */}
          <div className="field">
            <label htmlFor={`${formId}-username`}>{t('auth.username')}</label>
            <input
              id={`${formId}-username`}
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-describedby={registering ? `${formId}-hint` : undefined}
            />
            {registering && (
              <small className="field-hint" id={`${formId}-hint`}>
                {t('auth.usernameHint')}
              </small>
            )}
          </div>
          <div className="field">
            <label htmlFor={`${formId}-password`}>{t('auth.password')}</label>
            <div className="password">
              <input
                id={`${formId}-password`}
                className="input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={registering ? 'new-password' : 'current-password'}
                aria-describedby={registering ? `${formId}-password-hint` : undefined}
              />
              <button
                type="button"
                className="password-toggle press"
                aria-pressed={showPassword}
                aria-label={t('auth.showPassword')}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? t('auth.hide') : t('auth.show')}
              </button>
            </div>
            {registering && (
              <small className="field-hint" id={`${formId}-password-hint`}>
                {t('auth.passwordRule')}
              </small>
            )}
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              aria-describedby="remember-hint"
            />
            <span>
              {t('auth.remember')}
              <small id="remember-hint" className="check-hint">
                {t('auth.rememberHint')}
              </small>
            </span>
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
            <a href="/privacy">{t('settings.privacy')}</a>
          </p>
        </form>
      </main>
    </div>
  );
}
