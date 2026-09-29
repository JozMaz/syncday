import { GroupDot } from '@/features/groups';
import { useTheme } from '@/theme';
import { Icon, Pressable, Row, Text } from '@/ui';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  groupId?: string;
  symbol?: string;
}

export function ScopeChip({ label, selected, onPress, groupId, symbol }: Props) {
  const theme = useTheme();
  const tint = selected ? theme.color.onAccent : theme.color.text;

  return (
    <Pressable
      onPress={onPress}
      haptic="selection"
      scaleOnPress
      dimOnPress={false}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        borderRadius: theme.radius.pill,
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: selected ? theme.color.accent : theme.color.surface,
        borderWidth: 1,
        borderColor: selected ? theme.color.accent : theme.color.separator,
      }}
    >
      <Row gap="xs" align="center">
        {groupId ? <GroupDot groupId={groupId} /> : null}
        {symbol ? <Icon name={symbol} size={12} tint={tint} effect="bounce" trigger={selected} /> : null}
        <Text variant="callout" tint={tint} numberOfLines={1}>
          {label}
        </Text>
      </Row>
    </Pressable>
  );
}
