import type { AdminDevice } from './api/types';

/** Apple's model codes, which is all an iPhone tells an app about itself. */
const IPHONES: Record<string, string> = {
  'iPhone10,1': 'iPhone 8',
  'iPhone10,4': 'iPhone 8',
  'iPhone10,2': 'iPhone 8 Plus',
  'iPhone10,5': 'iPhone 8 Plus',
  'iPhone10,3': 'iPhone X',
  'iPhone10,6': 'iPhone X',
  'iPhone11,2': 'iPhone XS',
  'iPhone11,4': 'iPhone XS Max',
  'iPhone11,6': 'iPhone XS Max',
  'iPhone11,8': 'iPhone XR',
  'iPhone12,1': 'iPhone 11',
  'iPhone12,3': 'iPhone 11 Pro',
  'iPhone12,5': 'iPhone 11 Pro Max',
  'iPhone12,8': 'iPhone SE (2. gen.)',
  'iPhone13,1': 'iPhone 12 mini',
  'iPhone13,2': 'iPhone 12',
  'iPhone13,3': 'iPhone 12 Pro',
  'iPhone13,4': 'iPhone 12 Pro Max',
  'iPhone14,4': 'iPhone 13 mini',
  'iPhone14,5': 'iPhone 13',
  'iPhone14,2': 'iPhone 13 Pro',
  'iPhone14,3': 'iPhone 13 Pro Max',
  'iPhone14,6': 'iPhone SE (3. gen.)',
  'iPhone14,7': 'iPhone 14',
  'iPhone14,8': 'iPhone 14 Plus',
  'iPhone15,2': 'iPhone 14 Pro',
  'iPhone15,3': 'iPhone 14 Pro Max',
  'iPhone15,4': 'iPhone 15',
  'iPhone15,5': 'iPhone 15 Plus',
  'iPhone16,1': 'iPhone 15 Pro',
  'iPhone16,2': 'iPhone 15 Pro Max',
  'iPhone17,1': 'iPhone 16 Pro',
  'iPhone17,2': 'iPhone 16 Pro Max',
  'iPhone17,3': 'iPhone 16',
  'iPhone17,4': 'iPhone 16 Plus',
  'iPhone17,5': 'iPhone 16e',
  'iPhone18,1': 'iPhone 17 Pro',
  'iPhone18,2': 'iPhone 17 Pro Max',
  'iPhone18,3': 'iPhone 17',
  'iPhone18,4': 'iPhone Air',
};

/** "iPhone 13" for `iPhone14,5`; a model nobody has named yet keeps its code. */
export function deviceName(platform: string, model: string): string {
  if (!model) return platform === 'android' ? 'Android' : 'iPhone';
  if (model.startsWith('Simulator')) return 'Simulátor';
  if (IPHONES[model]) return IPHONES[model];
  if (model.startsWith('iPad')) return 'iPad';
  return model;
}

/** Older builds only tell the system, so the model shows once they update. */
export const modelPending = (device: Pick<AdminDevice, 'model'>) => device.model === '';

export function systemName(platform: string, version: string | null): string {
  const name = platform === 'android' ? 'Android' : 'iOS';
  return version ? `${name} ${version}` : name;
}

export function appLabel({ appVersion, appBuild }: Pick<AdminDevice, 'appVersion' | 'appBuild'>): string | null {
  if (appVersion) return appBuild ? `${appVersion} (${appBuild})` : appVersion;
  return appBuild ? `build ${appBuild}` : null;
}

/** For the overview's tallies, keyed `platform|model` and `platform|major`. */
export function modelLabel(key: string): string {
  const [platform = 'ios', model = ''] = key.split('|');
  return model ? deviceName(platform, model) : `${deviceName(platform, '')} (model zatím neznámý)`;
}

export function systemLabel(key: string): string {
  const [platform = 'ios', major = ''] = key.split('|');
  return systemName(platform, major || null);
}
