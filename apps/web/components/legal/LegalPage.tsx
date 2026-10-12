import type { ReactNode } from 'react';
import { Container } from '@/components/Container';

/** The frame of the support and legal pages: a title, a date, and readable prose. */
export function LegalPage({ title, effective, children }: { title: string; effective?: string; children: ReactNode }) {
  return (
    <Container className="max-w-[820px] pt-14 pb-16">
      <h1 className="text-[clamp(36px,6vw,52px)] leading-[1.05] font-bold tracking-[-0.03em]">{title}</h1>
      {effective && <p className="mt-1.5 text-ink-3">Effective {effective}</p>}
      <div className="mt-8 text-ink-2 [&_h2]:mt-10 [&_h2]:mb-2 [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-3 [&_strong]:text-ink [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </Container>
  );
}

/** A short highlighted aside within a legal page. */
export function Summary({ children }: { children: ReactNode }) {
  return <div className="my-7 rounded-[20px] bg-paper-2 px-6 py-5 [&>p]:mt-0">{children}</div>;
}
