import { useEffect, type RefObject } from 'react';
import Swiper from 'swiper';
import { FreeMode } from 'swiper/modules';

/**
 * Below `lg`, lets the element holding a `.swiper-wrapper` be dragged freely:
 * it can rest anywhere, with no snapping, autoplay or loop. CSS mode leaves the
 * touch to the phone's own scrolling, as Swiper's stutters on iOS as a finger
 * lands and lifts. Wider, it's left alone, so the same markup can be a grid.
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
        swiper ??= new Swiper(ref.current!, { modules: [FreeMode], slidesPerView: 'auto', freeMode: true, cssMode: true });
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
