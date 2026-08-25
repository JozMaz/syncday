import { useState } from 'react';
import { TextInput } from 'react-native';
import { ROW_HEIGHT, useTheme } from '@/theme';
import { Icon, Row } from '@/ui';

interface Props {
  onAdd: (text: string) => void;
}

export function ChecklistAddRow({ onAdd }: Props) {
  const theme = useTheme();
  const [draft, setDraft] = useState('');

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setDraft('');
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
      <Icon name="plus.circle" size={22} tint={theme.color.accent} />
      <TextInput
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={commit}
        onBlur={commit}
        placeholder="Add item"
        placeholderTextColor={theme.color.textTertiary}
        returnKeyType="next"
        blurOnSubmit={false}
        style={{ ...theme.type.body, flex: 1, color: theme.color.text }}
      />
    </Row>
  );
}
