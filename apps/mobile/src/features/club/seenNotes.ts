import { kv } from '@/storage/kv';

const SEEN = 'notes.seenUntil';
const ALERTED = 'notes.alertedUntil';

/** Notes are ordered by creation time, so "everything up to this moment" is enough. */
export const seenUntil = () => kv.get(SEEN) ?? '';
export const markSeen = (createdAt: string) => kv.set(SEEN, createdAt);

export const alertedUntil = () => kv.get(ALERTED);
export const markAlerted = (createdAt: string) => kv.set(ALERTED, createdAt);
