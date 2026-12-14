// Lets `node --test` load src/*.ts: native modules are swapped for the fakes in ./fakes and the
// app's path aliases are resolved like Metro does.
import { registerHooks } from 'node:module';

const here = new URL('.', import.meta.url);
const FAKES = {
  'expo-speech-recognition': new URL('fakes/expo-speech-recognition.mjs', here).href,
  'expo-audio': new URL('fakes/expo-audio.mjs', here).href,
  'expo-speech': new URL('fakes/expo-speech.mjs', here).href,
  'react-native': new URL('fakes/react-native.mjs', here).href,
  '@/lib/i18n': new URL('fakes/i18n.mjs', here).href,
};

registerHooks({
  resolve(specifier, context, next) {
    if (FAKES[specifier]) return { url: FAKES[specifier], shortCircuit: true };
    if (specifier.startsWith('@shared/')) {
      const url = new URL(`../../shared/${specifier.slice(8)}.js`, here).href;
      return { url, shortCircuit: true };
    }
    return next(specifier, context);
  },
  // The app's .ts files are ES modules (Metro reads them that way; package.json does not say so).
  load(url, context, next) {
    if (url.endsWith('.ts')) return next(url, { ...context, format: 'module-typescript' });
    return next(url, context);
  },
});
