import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { ROW_HEIGHT, useTheme } from '@/theme';
import { Icon, Pressable, Row } from '@/ui';

interface Props {
  text: string;
  done: boolean;
  onToggle?: () => void;
  onRename: (text: string) => void;
  onRemove: () => void;
  editable?: boolean;
}

function Box({ done, onToggle }: { done: boolean; onToggle?: () => void }) {
  const theme = useTheme();

  const circle = (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: done ? 0 : 1.5,
        borderColor: theme.color.separator,
        backgroundColor: done ? theme.color.accent : 'transparent',
      }}
    >
      {done ? <Icon name="checkmark" size={13} tint={theme.color.onAccent} /> : null}
    </View>
  );

  if (!onToggle) return circle;

  return (
    <Pressable haptic="light" onPress={onToggle} dimOnPress={false}>
      {circle}
    </Pressable>
  );
}

/**
 * One line, shared by the editor's draft list and the detail's live list, so a
 * tick box or a strike-through is styled in exactly one place.
 */
export function ChecklistRow({ text, done, onToggle, onRename, onRemove, editable = true }: Props) {
  const theme = useTheme();
  const [draft, setDraft] = useState(text);

  useEffect(() => setDraft(text), [text]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed === text) return;
    if (trimmed) onRename(trimmed);
    else onRemove();
  };

  return (
    <Row
      gap="md"
      align="center"
      style={{
        minHeight: ROW_HEIGHT - 8,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.sm,
      }}
    >
      <Box done={done} onToggle={onToggle} />

      <TextInput
        value={draft}
        onChangeText={setDraft}
        onBlur={commit}
        onSubmitEditing={commit}
        returnKeyType="done"
        editable={editable}
        placeholder="Item"
        placeholderTextColor={theme.color.textTertiary}
        style={{
          ...theme.type.body,
          flex: 1,
          color: done ? theme.color.textTertiary : theme.color.text,
          textDecorationLine: done ? 'line-through' : 'none',
        }}
      />

      {editable ? (
        <Pressable haptic="light" onPress={onRemove} dimOnPress>
          <Icon name="xmark" size={13} tint={theme.color.textTertiary} />
        </Pressable>
      ) : null}
    </Row>
  );
}
