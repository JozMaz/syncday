import { useEffect, useState } from 'react';
import { useTheme } from '@/theme';
import { FormBlock, FormGroup, Input } from '@/ui';

interface Props {
  value: string;
  /** Fires on every keystroke, or only when the field loses focus if `saveOnBlur`. */
  onChange: (notes: string) => void;
  saveOnBlur?: boolean;
  editable?: boolean;
}

/**
 * A plain multiline field, not a rich editor: somewhere to jot what this block
 * is actually for.
 */
export function NoteField({ value, onChange, saveOnBlur = false, editable = true }: Props) {
  const theme = useTheme();
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  return (
    <FormGroup>
      <FormBlock>
        <Input
          value={draft}
          onChangeText={(text) => {
            setDraft(text);
            if (!saveOnBlur) onChange(text);
          }}
          onBlur={() => {
            if (saveOnBlur && draft !== value) onChange(draft);
          }}
          editable={editable}
          placeholder={editable ? 'What is this for?' : ''}
          placeholderTextColor={theme.color.textTertiary}
          multiline
          textAlignVertical="top"
          style={{
            ...theme.type.body,
            color: theme.color.text,
            minHeight: 110,
            paddingTop: 0,
          }}
        />
      </FormBlock>
    </FormGroup>
  );
}
