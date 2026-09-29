import type { LocalDate, MarkOutcome } from '@scheduler/core';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export interface PreviewRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PreviewTarget {
  ruleId: string;
  date: LocalDate;
  repeats: boolean;
  /** False when the viewer only has read access to the group it belongs to. */
  canEdit: boolean;
  /** Undefined when the event cannot be marked yet, e.g. a day still ahead. */
  mark?: MarkOutcome | null;
  rect: PreviewRect;
  render: () => ReactNode;
}

interface PreviewValue {
  target: PreviewTarget | null;
  open: (target: PreviewTarget) => void;
  close: () => void;
}

const PreviewContext = createContext<PreviewValue | null>(null);

/**
 * One overlay for the whole day view. Each card measures itself and hands the
 * result over, so the lifted copy lands exactly where the original sits.
 */
export function EventPreviewProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<PreviewTarget | null>(null);

  const value = useMemo<PreviewValue>(
    () => ({
      target,
      open: setTarget,
      close: () => setTarget(null),
    }),
    [target],
  );

  return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>;
}

export function useEventPreview(): PreviewValue {
  const context = useContext(PreviewContext);
  if (!context) throw new Error('useEventPreview must be used inside <EventPreviewProvider>');
  return context;
}

/** Measures a view in window coordinates, resolving null if it has gone away. */
export function useMeasure() {
  return useCallback(
    (node: { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null) =>
      new Promise<PreviewRect | null>((resolve) => {
        if (!node) return resolve(null);
        node.measureInWindow((x, y, width, height) =>
          resolve(width > 0 && height > 0 ? { x, y, width, height } : null),
        );
      }),
    [],
  );
}
