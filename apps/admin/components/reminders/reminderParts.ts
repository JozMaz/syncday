import type { EventReminderTexts, NudgeLanguage, ReminderPart } from '@/lib/api/types';

export const MAX_TEMPLATE = 120;

/** What each part is, which placeholders it fills, and the one it cannot do without. */
export const PARTS: { part: ReminderPart; label: string; help: string; needs: string }[] = [
  { part: 'title', label: 'Titulek', help: '{title} = název události', needs: '{title}' },
  {
    part: 'countdown',
    label: 'Řádek s časem',
    help: '{countdown} = „Začíná za 10 min“ apod., {time} = čas začátku',
    needs: '{countdown}',
  },
  {
    part: 'other',
    label: 'Další připomínka ve stejnou chvíli',
    help: '{title} = jiná událost, {countdown} = „Končí za 5 min“ apod.',
    needs: '{title}',
  },
  { part: 'alongside', label: 'Začíná současně', help: '{names} = události, které začínají zároveň', needs: '{names}' },
  { part: 'next', label: 'Co je další', help: '{next} = další událost, {time} = její čas', needs: '{next}' },
];

/** What the app says when a part is left empty, so the admin sees what they are replacing. */
export const BUILT_IN: Record<NudgeLanguage, Record<ReminderPart, string>> = {
  cs: {
    title: '{title}',
    countdown: '{countdown} · {time}',
    other: '{title} · {countdown}',
    alongside: 'Současně: {names}',
    next: 'Potom: {next} · {time}',
  },
  en: {
    title: '{title}',
    countdown: '{countdown} · {time}',
    other: '{title} · {countdown}',
    alongside: 'At the same time: {names}',
    next: 'Next: {next} · {time}',
  },
  pl: {
    title: '{title}',
    countdown: '{countdown} · {time}',
    other: '{title} · {countdown}',
    alongside: 'Równocześnie: {names}',
    next: 'Potem: {next} · {time}',
  },
};

/** A day to show the wording on: gym at six, dinner alongside, reading after. */
const SAMPLE: Record<NudgeLanguage, Record<string, string>> = {
  cs: { title: 'Posilovna', countdown: 'Začíná za 10 min', time: '18:00', names: 'Večeře', next: 'Čtení', nextTime: '20:00' },
  en: { title: 'Gym', countdown: 'Starts in 10 min', time: '18:00', names: 'Dinner', next: 'Reading', nextTime: '20:00' },
  pl: { title: 'Siłownia', countdown: 'Zaczyna się za 10 min', time: '18:00', names: 'Kolacja', next: 'Czytanie', nextTime: '20:00' },
};

const fill = (template: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, value), template);

/** The sample reminder as a phone in `language` would show it. */
export function preview(texts: EventReminderTexts, language: NudgeLanguage) {
  const sample = SAMPLE[language];
  const part = (name: ReminderPart) => texts[name][language] || BUILT_IN[language][name];
  return {
    title: fill(part('title'), { title: sample.title! }),
    body: [
      fill(part('countdown'), { countdown: sample.countdown!, time: sample.time! }),
      fill(part('alongside'), { names: sample.names! }),
      fill(part('next'), { next: sample.next!, time: sample.nextTime! }),
    ].join('\n'),
  };
}
