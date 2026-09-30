import type { ExpoConfig } from 'expo/config';

const BUNDLE_ID = 'com.josh.scheduler';

const config: ExpoConfig = {
  name: 'Dayo',
  slug: 'scheduler',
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
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: '#4A86E4',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    versionCode: 1,
    predictiveBackGestureEnabled: true,
    permissions: ['android.permission.POST_NOTIFICATIONS', 'android.permission.SCHEDULE_EXACT_ALARM'],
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
  // Push tokens are issued per EAS project; `eas init` prints the id to put here.
  ...(process.env.EAS_PROJECT_ID
    ? { extra: { eas: { projectId: process.env.EAS_PROJECT_ID } } }
    : {}),
};

export default config;
