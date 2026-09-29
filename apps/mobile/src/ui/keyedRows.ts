import { Children, isValidElement, type Key, type ReactNode } from 'react';

/** The child's own key, so a row keeps its identity when one above it goes. */
export function keyedRows(children: ReactNode): { key: Key; child: ReactNode }[] {
  return Children.toArray(children)
    .filter(Boolean)
    .map((child, index) => ({
      key: isValidElement(child) && child.key !== null ? child.key : index,
      child,
    }));
}
