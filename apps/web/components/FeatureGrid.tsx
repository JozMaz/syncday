import { cn } from '@/lib/cn';
import { ProTag } from './ProTag';
import { Reveal } from './Reveal';
import { blockFills, type BlockColor } from './TimeBlock';

export interface Feature {
  title: string;
  body: string;
  pro?: boolean;
  color: BlockColor;
}

/** Short titled notes in three columns, each under a chip of the app's block colours. */
export function FeatureGrid({ items }: { items: Feature[] }) {
  return (
    <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <Reveal as="article" key={item.title} step={index % 3}>
          <span className={cn('mb-[18px] block h-2.5 w-7 rounded', blockFills[item.color])} />
          <h3 className="text-xl font-bold tracking-[-0.015em]">
            {item.title}
            {item.pro && <ProTag />}
          </h3>
          <p className="mt-2 text-ink-2">{item.body}</p>
        </Reveal>
      ))}
    </div>
  );
}
