// AlterPerks Expo config. Uses env vars for keys so secrets don't live in source.
// See .env / .env.local.
const fs = require('node:fs');
const path = require('node:path');

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
  '121453957970-cbqgigtc1ospchqbi1oc6t5pog76t7fh.apps.googleusercontent.com';

// Replace with the real iOS reversed client ID from GoogleService-Info.plist once issued.
const IOS_REVERSED_CLIENT_ID =
  process.env.EXPO_PUBLIC_IOS_REVERSED_CLIENT_ID ||
  'com.googleusercontent.apps.PLACEHOLDER_IOS_CLIENT_ID';

// Returns an absolute path if the given relative path exists on disk, else undefined.
// Expo's prebuild hard-fails if `googleServicesFile` points at a missing file, so we
// only include the key when the file is actually present.
function existingFile(relative) {
  const abs = path.resolve(__dirname, relative);
  return fs.existsSync(abs) ? relative : undefined;
}

const ANDROID_GOOGLE_SERVICES =
  existingFile(process.env.ANDROID_GOOGLE_SERVICES_FILE ?? './google-services.json');
const IOS_GOOGLE_SERVICES =
  existingFile(process.env.IOS_GOOGLE_SERVICES_FILE ?? './GoogleService-Info.plist');

module.exports = ({ config }) => ({
  ...config,
  name: 'AlterPerks',
  slug: 'alterperks',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'alterperks',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,

  splash: {
    image: './assets/images/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#00A54F',
  },

  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.alterperks.app',
    ...(IOS_GOOGLE_SERVICES ? { googleServicesFile: IOS_GOOGLE_SERVICES } : {}),
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      CFBundleURLTypes: [
        {
          CFBundleURLSchemes: [IOS_REVERSED_CLIENT_ID],
        },
      ],
    },
  },

  android: {
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#00A54F',
    },
    package: 'com.alterperks.app',
    ...(ANDROID_GOOGLE_SERVICES ? { googleServicesFile: ANDROID_GOOGLE_SERVICES } : {}),
  },

  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/images/favicon.png',
  },

  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      '@react-native-google-signin/google-signin',
      {
        iosUrlScheme: IOS_REVERSED_CLIENT_ID,
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission: 'Allow AlterPerks to verify your journeys.',
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/notification-icon.png',
        color: '#00A54F',
      },
    ],
  ],

  experiments: {
    typedRoutes: true,
  },

  extra: {
    googleWebClientId: GOOGLE_WEB_CLIENT_ID,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    eas: {
      projectId: 'b777a96a-ed2d-4640-bc63-82db12a00f1d',
    },
  },
});
