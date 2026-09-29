import { createContext, useContext } from 'react';

const BleedContext = createContext(0);

export const BleedProvider = BleedContext.Provider;

/**
 * How far a full-width list may reach past its parent's padding to touch the
 * screen edges. Zero outside a screen that set it, so a group dropped into a
 * card or sheet stays a card.
 */
export function useBleed(): number {
  return useContext(BleedContext);
}
