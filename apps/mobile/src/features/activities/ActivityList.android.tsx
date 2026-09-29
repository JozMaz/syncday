import type { Activity } from '@scheduler/core';
import { StyleSheet, View } from 'react-native';
import ReorderableList from 'react-native-reorderable-list';
import { t } from '@/i18n';
import { GUTTER, useTheme } from '@/theme';
import { useActionMenu } from '@/ui';
import type { ActivityListProps } from './ActivityList.types';
import { ActivityRow, TILE } from './ActivityRow';

/** Drag by the handle to reorder; long-press a row for the rest, including delete. */
export function ActivityList({ activities, onMove, onDelete, onSelect }: ActivityListProps) {
  const theme = useTheme();
  const showMenu = useActionMenu();

  const openMenu = (activity: Activity) =>
    showMenu({
      title: activity.name,
      cancelLabel: t('common.cancel'),
      options: [
        { label: t('common.edit'), onPress: () => onSelect(activity) },
        { label: t('common.delete'), destructive: true, onPress: () => onDelete(activity) },
      ],
    });

  return (
    <ReorderableList
      data={[...activities]}
      keyExtractor={(activity) => activity.id}
      onReorder={({ from, to }) => onMove(from, to > from ? to + 1 : to)}
      contentContainerStyle={{ paddingTop: theme.spacing.md, paddingBottom: 96 }}
      ItemSeparatorComponent={() => (
        <View style={{ backgroundColor: theme.color.surface }}>
          <View
            style={{
              height: StyleSheet.hairlineWidth,
              marginLeft: GUTTER + TILE + theme.spacing.lg,
              backgroundColor: theme.color.separator,
            }}
          />
        </View>
      )}
      renderItem={({ item }) => (
        <ActivityRow
          activity={item}
          onPress={() => onSelect(item)}
          onLongPress={() => openMenu(item)}
        />
      )}
    />
  );
}
