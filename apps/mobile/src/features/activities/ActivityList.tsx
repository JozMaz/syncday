import { Host, HStack, Image, List, Spacer, Text } from '@expo/ui/swift-ui';
import {
  background,
  clipShape,
  contentShape,
  font,
  frame,
  listRowInsets,
  onTapGesture,
  shapes,
} from '@expo/ui/swift-ui/modifiers';
import { useTheme } from '@/theme';
import type { ActivityListProps } from './ActivityList.types';

const TILE = 30;

/**
 * A native SwiftUI list, which brings drag-to-reorder and swipe-to-delete with
 * it. Re-implementing either in JS would mean rebuilding gestures the platform
 * already ships.
 */
export function ActivityList({ activities, onMove, onDelete, onSelect }: ActivityListProps) {
  const theme = useTheme();

  return (
    <Host style={{ flex: 1 }} colorScheme={theme.scheme} seedColor={theme.color.accent}>
      <List>
        <List.ForEach
          onMove={(sources, destination) => {
            const from = sources[0];
            if (from === undefined) return;
            onMove(from, destination);
          }}
          onDelete={(indices) => {
            const target = activities[indices[0] ?? -1];
            if (target) onDelete(target);
          }}
        >
          {activities.map((activity) => {
            const ramp = theme.ramp(activity.color);

            return (
              <HStack
                key={activity.id}
                spacing={12}
                modifiers={[
                  listRowInsets({ top: 6, bottom: 6, leading: 16, trailing: 16 }),
                  // The whole row opens the editor, not only the icon and the name.
                  contentShape(shapes.rectangle()),
                  onTapGesture(() => onSelect(activity)),
                ]}
              >
                <Image
                  systemName={activity.symbol as never}
                  size={15}
                  color={ramp.text}
                  modifiers={[
                    frame({ width: TILE, height: TILE }),
                    background(ramp.soft),
                    clipShape('roundedRectangle'),
                  ]}
                />

                <Text modifiers={[font({ size: 15, weight: 'medium' })]}>{activity.name}</Text>

                <Spacer />

                <Image systemName="chevron.right" size={13} color={theme.color.textTertiary} />
              </HStack>
            );
          })}
        </List.ForEach>
      </List>
    </Host>
  );
}
