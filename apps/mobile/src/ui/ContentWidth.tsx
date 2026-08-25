import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';
import { GUTTER } from '@/theme';

const ContentWidthContext = createContext<number | null>(null);

export const ContentWidthProvider = ContentWidthContext.Provider;

/**
 * Native controls report generous intrinsic widths, which can stretch a scroll
 * view's content past the viewport. Measuring the container once and pinning
 * children to it keeps every row inside the screen.
 */
export function useContentWidth(): number {
  const measured = useContext(ContentWidthContext);
  const { width } = useWindowDimensions();
  return measured ?? width - GUTTER * 2;
}
