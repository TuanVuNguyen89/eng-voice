// Lint rules for the mobile app: Expo's recommended set plus the same style rules as the web app.
// Run with `npm run lint` (`npm run lint:fix` to auto-fix).
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*', 'ios/*', 'android/*']),
  expoConfig,
  {
    rules: {
      'react-hooks/exhaustive-deps': 'error',
      eqeqeq: ['error', 'smart'],
      curly: ['error', 'multi-line'], // a one-line `if (x) return;` is fine; anything longer gets braces
      'prefer-const': 'error',
      'no-var': 'error',
      'object-shorthand': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
]);
