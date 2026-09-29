import { useCallback } from 'react';
import { ActionSheetIOS } from 'react-native';
import type { ActionMenuProviderProps, ShowActionMenu } from './ActionMenu.types';

export function ActionMenuProvider({ children }: ActionMenuProviderProps) {
  return children;
}

export function useActionMenu(): ShowActionMenu {
  return useCallback(({ title, options, cancelLabel }) => {
    const destructive = options.flatMap((option, index) => (option.destructive ? [index] : []));
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        options: [...options.map((option) => option.label), cancelLabel],
        cancelButtonIndex: options.length,
        destructiveButtonIndex: destructive,
      },
      (index) => options[index]?.onPress(),
    );
  }, []);
}
