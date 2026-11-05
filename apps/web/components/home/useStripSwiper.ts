import { useEffect, type RefObject } from 'react';
import Swiper from 'swiper';
import { FreeMode } from 'swiper/modules';

/**
 * Below `lg`, lets the element holding a `.swiper-wrapper` be dragged freely:
 * it can rest anywhere, with no snapping, autoplay or loop. Wider, it's left
 * alone, so the same markup can be laid out as a grid.
 */
export function useStripSwiper(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const wide = matchMedia('(min-width: 64rem)');
    let swiper: Swiper | undefined;

    const sync = () => {
      if (wide.matches) {
        swiper?.destroy();
        swiper = undefined;
      } else {
        swiper ??= new Swiper(ref.current!, { modules: [FreeMode], slidesPerView: 'auto', freeMode: true });
      }
    };

    sync();
    wide.addEventListener('change', sync);
    return () => {
      wide.removeEventListener('change', sync);
      swiper?.destroy();
    };
  }, [ref]);
}
