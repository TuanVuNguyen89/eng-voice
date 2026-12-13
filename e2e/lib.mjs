// Shared helpers for the web end-to-end checks against the local Docker stack (see README.md).
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

export const APP = process.env.E2E_APP || 'http://localhost:8080';
export const FAKE = process.env.E2E_FAKE_AI || 'http://localhost:18999';
const DIR = new URL('.', import.meta.url).pathname;
const ROOT = new URL('..', import.meta.url).pathname;
export const OUT = `${DIR}shots`;
mkdirSync(OUT, { recursive: true });

/** docker compose for the local stack, e.g. stack('stop backend'). */
export function stack(args) {
  const project = process.env.E2E_COMPOSE_PROJECT || 'eng-voice';
  execSync(`docker compose -p ${project} ${args}`, { cwd: ROOT, stdio: 'ignore' });
}

/** Runs SQL in the stack's database and returns psql's plain output. */
export function sql(query) {
  const project = process.env.E2E_COMPOSE_PROJECT || 'eng-voice';
  return execSync(`docker compose -p ${project} exec -T postgres psql -U speak -d speak -tA`, {
    cwd: ROOT,
    input: query,
  })
    .toString()
    .trim();
}

// The fake microphone's input: 0.4 s quiet, 1.8 s of a voice-like hum, 4 s quiet (16 kHz mono),
// so the app hears a sentence and then the silence that ends the turn.
const VOICE = `${OUT}/voice.wav`;
if (!existsSync(VOICE)) {
  const rate = 16000;
  const n = Math.round(6.2 * rate);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let v = 0;
    if (t >= 0.4 && t < 2.2) {
      const syllables = 0.5 + 0.5 * Math.sin(2 * Math.PI * 4 * t); // about four syllables a second
      v =
        syllables *
        (Math.sin(2 * Math.PI * 160 * t) +
          0.5 * Math.sin(2 * Math.PI * 320 * t) +
          0.25 * Math.sin(2 * Math.PI * 640 * t));
    }
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * 0.45)) * 32767), 44 + i * 2);
  }
  writeFileSync(VOICE, buf);
}

const results = [];
export function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  return !!ok;
}
export function summary() {
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  for (const f of failed) console.log(`  FAILED: ${f.name} ${f.detail}`);
  return failed.length;
}

export async function fake(control) {
  const r = await fetch(`${FAKE}/control`, { method: 'POST', body: JSON.stringify(control) });
  return r.json();
}
export async function fakeLog() {
  return (await fetch(`${FAKE}/log`)).json();
}

export async function register(prefix = 'e2e') {
  const username = `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
  const password = 'secret123';
  const r = await fetch(`${APP}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!r.ok) throw new Error(`register ${r.status} ${await r.text()}`);
  const { token } = await r.json(); // a session token, "sao_…"
  return { username, password, token, basic: Buffer.from(`${username}:${password}`).toString('base64') };
}
export async function api(user, path, init = {}) {
  const r = await fetch(`${APP}/api${path}`, {
    ...init,
    headers: {
      Authorization: user.token.startsWith('sao_') ? `Bearer ${user.token}` : `Basic ${user.token}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const text = await r.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: r.status, body };
}

/**
 * A browser with a fake microphone (plays voice.wav once per capture) and the page, signed in
 * as `user` when given. prefs: stored settings (voiceInput 'server' by default so the mic path
 * uses the server recognizer, which the fake AI answers).
 */
export async function open({
  user,
  prefs = {},
  dark = false,
  mobile = false,
  locale = 'en-US',
  path = '/',
} = {}) {
  const browser = await chromium.launch({
    // Full Chromium (not the headless shell) for the fake microphone; E2E_CHROME picks another build.
    ...(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : { channel: 'chromium' }),
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${VOICE}%noloop`,
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: dark ? 'dark' : 'light',
    locale,
    permissions: ['microphone'],
  });
  const store = {
    'speakbot.prefs.v2': JSON.stringify({ voiceInput: 'server', ...prefs }),
    ...(user ? { 'speakbot.auth': JSON.stringify({ username: user.username, token: user.token }) } : {}),
  };
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, store);
  const page = await ctx.newPage();
  const errors = [];
  const bad = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource'))
      errors.push(`console: ${m.text().slice(0, 200)}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/api/'))
      bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(APP, '')}`);
  });
  await page.goto(APP + path);
  await page.waitForLoadState('networkidle').catch(() => {});
  const shot = async (name) => page.screenshot({ path: `${OUT}/${name}.png` });
  return { browser, ctx, page, errors, bad, shot };
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Waits until the element shows (isVisible() does not wait). */
export const seen = (loc, ms = 12000) =>
  loc
    .first()
    .waitFor({ state: 'visible', timeout: ms })
    .then(
      () => true,
      () => false,
    );
