import { TextInput } from 'react-native';
import { useTheme } from '@/theme';
import { FormRow } from '@/ui';

interface Props {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

export function NumberRow({ label, value, onChange }: Props) {
  const theme = useTheme();

  return (
    <FormRow label={label}>
      <TextInput
        value={value > 0 ? String(value) : ''}
        onChangeText={(text) => onChange(Number(text.replace(/\D/g, '')) || 0)}
        keyboardType="number-pad"
        returnKeyType="done"
        placeholder="0"
        placeholderTextColor={theme.color.textTertiary}
        style={{ ...theme.type.body, color: theme.color.text, minWidth: 80, textAlign: 'right' }}
      />
    </FormRow>
  );
}
