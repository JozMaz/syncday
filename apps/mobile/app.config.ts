import type { ExpoConfig } from 'expo/config';

const BUNDLE_ID = 'com.josh.scheduler';

const config: ExpoConfig = {
  name: 'Dayo',
  slug: 'scheduler',
  // iOS only: there is no Android build, so prebuild never generates one.
  platforms: ['ios'],
  version: '0.1.0',
  scheme: 'scheduler',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    // Icon Composer bundle: iOS renders its light, dark and tinted looks itself.
    icon: './assets/blue-dayo.icon',
    supportsTablet: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  plugins: [
    'expo-router',
    'expo-web-browser',
    'expo-apple-authentication',
    [
      'expo-image-picker',
      {
        photosPermission: 'Dayo uses your photos so you can pick a profile picture.',
        cameraPermission: 'Dayo uses your camera so you can take a profile picture.',
      },
    ],
    'expo-sqlite',
    'expo-localization',
    'expo-secure-store',
    'expo-background-task',
    [
      'expo-notifications',
      {
        color: '#0A84FF',
      },
    ],
    [
      'expo-calendar',
      {
        calendarPermission: 'Dayo reads your calendar so you can import existing events into your day.',
      },
    ],
    [
      'expo-widgets',
      {
        widgets: [
          {
            name: 'CurrentActivity',
            displayName: 'Current activity',
            description: 'Shows what you are doing now and what comes next.',
            supportedFamilies: [
              'systemSmall',
              'systemMedium',
              'systemLarge',
              'accessoryRectangular',
              'accessoryInline',
            ],
            contentMarginsDisabled: false,
          },
          {
            name: 'Habits',
            displayName: 'Habits',
            description: 'Your water and daily goals at a glance.',
            supportedFamilies: ['systemSmall', 'systemMedium'],
            contentMarginsDisabled: false,
          },
        ],
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        backgroundColor: '#FFFFFF',
        dark: { backgroundColor: '#000000' },
        imageWidth: 200,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  owner: 'jozmaz',
  extra: {
    eas: { projectId: 'dc3c7625-8741-4a78-ab42-fe80753bf827' },
  },
};

export default config;
