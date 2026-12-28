import type { DevicePlatform } from '../db/schema';

export interface DeviceInfo {
  platform: DevicePlatform;
  model: string;
  osVersion: string | null;
  appVersion: string | null;
  appBuild: string | null;
}

const MAX_LENGTH = 64;

/** Plain printable text of a sane length, or nothing. */
function clean(value: string | null | undefined): string | null {
  const text = value?.replace(/[^\x20-\x7E]/g, '').trim().slice(0, MAX_LENGTH);
  return text ? text : null;
}

/** Darwin 25 is iOS 26; before that iOS ran six behind. */
function iosFromDarwin(major: number, minor: number): string {
  return `${major >= 25 ? major + 1 : major - 6}.${minor}`;
}

/**
 * Builds before 1.0.4 send only URLSession's own agent, e.g.
 * `Syncday/16 CFNetwork/3860.100.1 Darwin/25.2.0`: the build and the system,
 * never the model.
 */
function fromUserAgent(agent: string | null): DeviceInfo | null {
  const match = agent?.match(/^[^/]+\/([\w.]+) CFNetwork\/[\d.]+ Darwin\/(\d+)\.(\d+)/);
  if (!match) return null;
  return {
    platform: 'ios',
    model: '',
    osVersion: iosFromDarwin(Number(match[2]), Number(match[3])),
    appVersion: null,
    appBuild: clean(match[1]),
  };
}

/** What the app says it runs on, from the `X-Syncday-*` headers it sends since 1.0.4. */
export function deviceFrom(headers: Headers): DeviceInfo | null {
  const platform = headers.get('X-Syncday-Platform');
  if (platform !== 'ios' && platform !== 'android') return fromUserAgent(headers.get('User-Agent'));
  return {
    platform,
    model: clean(headers.get('X-Syncday-Model')) ?? '',
    osVersion: clean(headers.get('X-Syncday-OS')),
    appVersion: clean(headers.get('X-Syncday-App')),
    appBuild: clean(headers.get('X-Syncday-Build')),
  };
}
