import { isChecklistItemDone, type ChecklistItem, type LocalDate } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Column, Icon, Row, Text } from '@/ui';
import { CHECKLIST_LINE_HEIGHT } from './layout';

interface Props {
  items: ChecklistItem[];
  hidden: number;
  /** A line shared by a series is ticked per day, so the day decides. */
  date: LocalDate;
  tint: string;
}

/**
 * Read-only on the day view. Ticking here would fight the card's own tap, which
 * opens the event; the boxes are interactive in the detail instead.
 */
function Line({ item, date, tint }: { item: ChecklistItem; date: LocalDate; tint: string }) {
  const theme = useTheme();
  const done = isChecklistItemDone(item, date);

  return (
    <Row gap="sm" align="center" style={{ height: CHECKLIST_LINE_HEIGHT }}>
      <View
        style={{
          width: 13,
          height: 13,
          borderRadius: 6.5,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: done ? 0 : 1.2,
          borderColor: theme.color.textTertiary,
          backgroundColor: done ? tint : 'transparent',
        }}
      >
        {done ? <Icon name="checkmark" size={8} tint={theme.color.surface} /> : null}
      </View>

      <Text
        variant="caption"
        color={done ? 'tertiary' : 'secondary'}
        numberOfLines={1}
        style={{
          flex: 1,
          fontSize: 11,
          textDecorationLine: done ? 'line-through' : 'none',
        }}
      >
        {item.text}
      </Text>
    </Row>
  );
}

export function CardChecklist({ items, hidden, date, tint }: Props) {
  if (items.length === 0 && hidden === 0) return null;

  return (
    <Column pointerEvents="none">
      {items.map((item) => (
        <Line key={item.id} item={item} date={date} tint={tint} />
      ))}

      {hidden > 0 ? (
        <Text variant="caption" color="tertiary" style={{ fontSize: 10 }}>
          {`+${hidden} more`}
        </Text>
      ) : null}
    </Column>
  );
}
