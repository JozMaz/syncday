import type { Priority } from '@scheduler/core';
import { Switch } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { FormRow, Icon, Row, Text } from '@/ui';

interface Props {
  value: Priority;
  onChange: (priority: Priority) => void;
}

export function PriorityField({ value, onChange }: Props) {
  const theme = useTheme();
  const high = value === 'high';

  return (
    <FormRow>
      <Row gap="sm" align="center" style={{ flex: 1 }}>
        <Icon
          name={high ? 'flag.fill' : 'flag'}
          size={17}
          tint={high ? theme.color.accent : theme.color.textSecondary}
          effect="bounce"
          trigger={high}
        />
        <Text variant="body">{t('editor.priorityHigh')}</Text>
      </Row>
      <Switch value={high} onValueChange={(on) => onChange(on ? 'high' : 'none')} />
    </FormRow>
  );
}
