import type { NudgeMessage } from '@/lib/api/types';
import { DAYS } from './WeekdayPicker';

export const MAX_MESSAGES = 10;

export const blankMessage = (): NudgeMessage => ({ title: { cs: '', en: '', pl: '' }, body: { cs: '', en: '', pl: '' } });

const isBlank = (message: NudgeMessage) =>
  [...Object.values(message.title), ...Object.values(message.body)].every((text) => text.trim() === '');

const chosen = (weekdays: number) => DAYS.filter(({ bit }) => (weekdays & (1 << bit)) !== 0);

/** The chosen days' short names, Monday first, as the phones count them. */
export const chosenDays = (weekdays: number) => chosen(weekdays).map(({ label }) => label);

/**
 * Each chosen day keeps its own message: a new day gets an empty one in its
 * place, and a day taken away leaves its message in `stash`, so choosing the
 * day again brings the words back.
 */
export function messagesForDays(
  messages: NudgeMessage[],
  before: number,
  after: number,
  stash: Map<number, NudgeMessage>,
): NudgeMessage[] {
  const was = chosen(before).map(({ bit }) => bit);
  if (messages.length !== was.length) return fitMessages(messages, after);
  const byDay = new Map(was.map((bit, index) => [bit, messages[index]!]));
  const now = chosen(after).map(({ bit }) => bit);
  for (const bit of was) if (!now.includes(bit)) stash.set(bit, byDay.get(bit)!);
  const next = now.map((bit) => byDay.get(bit) ?? stash.get(bit) ?? blankMessage());
  return next.length > 0 ? next : messages.slice(0, 1);
}

/** Without a message for every day, empty ones are added or dropped at the end. */
function fitMessages(messages: NudgeMessage[], weekdays: number): NudgeMessage[] {
  const days = Math.min(chosenDays(weekdays).length, MAX_MESSAGES);
  const next = [...messages];
  while (next.length < days) next.push(blankMessage());
  while (next.length > Math.max(days, 1) && isBlank(next[next.length - 1]!)) next.pop();
  return next;
}

/** Which day a message goes out on, while there is exactly one message a day. */
export function dayOf(index: number, messages: number, weekdays: number): string | null {
  const days = chosenDays(weekdays);
  return messages === days.length ? (days[index] ?? null) : null;
}

/** What happens when the messages and the days do not pair up one to one. */
export function pairingNote(messages: number, weekdays: number): string | null {
  const days = chosenDays(weekdays).length;
  if (days === 0 || messages === days) return null;
  return messages > days
    ? 'Zpráv je víc než vybraných dnů, takže se po týdnech střídají.'
    : 'Zpráv je méně než vybraných dnů, takže se opakují.';
}
