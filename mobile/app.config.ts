import type { ExpoConfig } from 'expo/config';

// ---------------------------------------------------------------------------
// Placeholders: change both freely until the app is registered on App Store Connect
// or uploaded to Google Play. After that, BUNDLE_ID can never change.
const APP_NAME = 'Sao'; // the name under the icon
const BUNDLE_ID = 'vn.id.ntuanvu89.engvoice'; // iOS bundle identifier and Android package
// ---------------------------------------------------------------------------

const config: ExpoConfig = {
  name: APP_NAME,
  slug: 'speak-english-with-sao',
  version: '0.1.0',
  scheme: 'sao', // deep links: sao://
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic', // follows the phone's light/dark setting unless the learner picks one
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: true,
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: '#6ec6ff', // sky, like the web header
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png', // web is only used to preview screens during development
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    [
      'expo-speech-recognition',
      {
        microphonePermission:
          'Sao listens to you speak English and keeps a recording of each turn so you can replay it.',
        speechRecognitionPermission:
          'Sao turns what you say into text so it can answer you and check your English.',
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/notification-icon.png', // Android status bar: white on transparent
        color: '#6ec6ff', // sky, like the web header
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 180,
        backgroundColor: '#fff9ec', // theme paper color, light
        dark: { backgroundColor: '#15172c' }, // and dark
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
