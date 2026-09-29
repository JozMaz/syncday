import {
  Column,
  Host,
  ListItem,
  ModalBottomSheet,
  Text,
  type ModalBottomSheetRef,
} from '@expo/ui/jetpack-compose';
import { clickable, padding } from '@expo/ui/jetpack-compose/modifiers';
import { useRef } from 'react';
import { useTheme } from '@/theme';
import type { ActionMenuOption, ActionMenuRequest } from './ActionMenu.types';

const HIDE_MS = 300;

interface Props {
  request: ActionMenuRequest;
  onClose: () => void;
}

/** Android's answer to an action sheet: a Material bottom sheet of full-width rows. */
export function ActionSheet({ request, onClose }: Props) {
  const theme = useTheme();
  const sheet = useRef<ModalBottomSheetRef>(null);

  // The choice runs once the sheet has slid away, so a screen it opens is not covered;
  // the cap keeps a hide that never settles from swallowing the choice.
  const choose = async (option: ActionMenuOption) => {
    await Promise.race([sheet.current?.hide(), new Promise((done) => setTimeout(done, HIDE_MS))]);
    onClose();
    option.onPress();
  };

  return (
    <Host matchContents colorScheme={theme.scheme} seedColor={theme.color.accent}>
      <ModalBottomSheet
        ref={sheet}
        onDismissRequest={onClose}
        containerColor={theme.color.surface}
        skipPartiallyExpanded
      >
        <Column modifiers={[padding(0, 0, 0, 24)]}>
          {request.title ? (
            <Text
              color={theme.color.textSecondary}
              style={{ typography: 'titleSmall' }}
              modifiers={[padding(16, 4, 16, 8)]}
            >
              {request.title}
            </Text>
          ) : null}
          {request.options.map((option) => (
            <ListItem
              key={option.label}
              colors={{
                containerColor: theme.color.surface,
                contentColor: option.destructive ? theme.color.danger : theme.color.text,
              }}
              modifiers={[
                clickable(() => void choose(option)),
              ]}
            >
              <ListItem.HeadlineContent>
                <Text color={option.destructive ? theme.color.danger : theme.color.text}>
                  {option.label}
                </Text>
              </ListItem.HeadlineContent>
            </ListItem>
          ))}
        </Column>
      </ModalBottomSheet>
    </Host>
  );
}
