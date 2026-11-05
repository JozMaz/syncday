'use client';

import { motion } from 'motion/react';
import { ease } from '@/components/Reveal';

/** Everyone a group holds, one dot each. Only the first one pays. */
export function SeatDots({ seats }: { seats: number }) {
  return (
    <div aria-hidden="true" className="grid w-fit grid-cols-10 gap-2 sm:gap-3">
      {Array.from({ length: seats }, (_, index) => (
        <motion.i
          key={index}
          className={
            index === 0
              ? 'size-5 rounded-full bg-[#8fb6ff] shadow-[0_0_0_4px_rgb(143_182_255/0.22)] sm:size-7'
              : 'size-5 rounded-full bg-white/16 sm:size-7'
          }
          variants={{
            hidden: { opacity: 0, scale: 0.5 },
            shown: { opacity: 1, scale: 1, transition: { duration: 0.5, ease, delay: 0.15 + index * 0.012 } },
          }}
        />
      ))}
    </div>
  );
}
