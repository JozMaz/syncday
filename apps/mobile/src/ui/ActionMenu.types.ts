import type { ReactNode } from 'react';

export interface ActionMenuOption {
  label: string;
  destructive?: boolean;
  onPress: () => void;
}

export interface ActionMenuRequest {
  title?: string;
  options: ActionMenuOption[];
  /** Only iOS lists a cancel row; Android dismisses by back or a tap outside. */
  cancelLabel: string;
}

export type ShowActionMenu = (request: ActionMenuRequest) => void;

export interface ActionMenuProviderProps {
  children: ReactNode;
}
