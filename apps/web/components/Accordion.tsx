import { Reveal } from './Reveal';

export interface Question {
  question: string;
  answer: string;
}

/** Questions that open in place, needing no script of their own. */
export function Accordion({ items }: { items: Question[] }) {
  return (
    <Reveal className="mx-auto max-w-[820px] border-t border-line">
      {items.map((item) => (
        <details key={item.question} className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-[22px] text-[19px] font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
            {item.question}
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 translate-y-[-3px] rotate-45 border-r-2 border-b-2 border-ink-3 transition-transform duration-300 ease-soft group-open:translate-y-0.5 group-open:-rotate-135"
            />
          </summary>
          <p className="-mt-1.5 mb-6 max-w-[64ch] text-ink-2">{item.answer}</p>
        </details>
      ))}
    </Reveal>
  );
}
