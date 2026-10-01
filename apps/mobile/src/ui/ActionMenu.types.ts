import type { ReactNode } from 'react';

export interface ActionMenuOption {
  label: string;
  destructive?: boolean;
  onPress: () => void;
}

export interface ActionMenuRequest {
  title?: string;
  options: ActionMenuOption[];
  /** The sheet's own cancel row. */
  cancelLabel: string;
}

export type ShowActionMenu = (request: ActionMenuRequest) => void;

export interface ActionMenuProviderProps {
  children: ReactNode;
}
