const DEFAULT_API_URL = 'http://localhost:8787';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL;

export const SYNC_ENABLED = process.env.EXPO_PUBLIC_SYNC_DISABLED !== '1';
