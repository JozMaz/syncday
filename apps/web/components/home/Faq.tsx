import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { faqs } from '@/lib/content';

export function Faq() {
  return (
    <Section label="Questions" className="pb-10 sm:pb-16 lg:pb-20">
      <SectionHeading align="center" title="Questions" />
      <Reveal className="mx-auto max-w-[820px] border-t border-line">
        {faqs.map((faq) => (
          <details key={faq.question} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-[22px] text-[19px] font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
              {faq.question}
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 translate-y-[-3px] rotate-45 border-r-2 border-b-2 border-ink-3 transition-transform duration-300 ease-soft group-open:translate-y-0.5 group-open:-rotate-135"
              />
            </summary>
            <p className="-mt-1.5 mb-6 max-w-[64ch] text-ink-2">{faq.answer}</p>
          </details>
        ))}
      </Reveal>
    </Section>
  );
}
