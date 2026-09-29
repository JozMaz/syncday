import { BlurView } from 'expo-blur';
import { Modal, Pressable as RawPressable, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { Icon, Row, Text } from '@/ui';
import { buildContextMenu, type EventAction } from './eventActions';
import { useEventPreview } from './EventPreviewContext';
import { MENU_ROW_HEIGHT, MENU_WIDTH, placePreview } from './previewLayout';
import type { RunEventAction } from './useEventActions';

interface Props {
  onRunAction: RunEventAction;
}

/**
 * The system context menu cannot wrap a React Native view, so this recreates
 * its shape: everything behind blurs, the pressed card stays sharp where it
 * was, and its actions appear beneath.
 */
export function EventPreviewOverlay({ onRunAction }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const { target, close } = useEventPreview();

  if (!target) return null;

  const entries = buildContextMenu(target.repeats, target.canEdit, target.mark);
  const placement = placePreview(target.rect, entries.length, screen, insets);

  const run = (action: Exclude<EventAction, 'cancel'>) => {
    close();
    onRunAction(action, target.ruleId, target.date);
  };

  return (
    <Modal transparent animationType="none" onRequestClose={close} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)} style={{ flex: 1 }}>
        <RawPressable style={{ flex: 1 }} onPress={close}>
          <BlurView
            intensity={40}
            tint={theme.scheme === 'dark' ? 'dark' : 'light'}
            style={{ flex: 1 }}
          />
        </RawPressable>

        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: target.rect.y,
            left: target.rect.x,
            width: target.rect.width,
          }}
        >
          {target.render()}
        </View>

        <View
          style={{
            position: 'absolute',
            top: placement.menuTop,
            left: placement.menuLeft,
            width: MENU_WIDTH,
            borderRadius: theme.radius.lg,
            overflow: 'hidden',
          }}
        >
          <BlurView
            intensity={80}
            tint={theme.scheme === 'dark' ? 'systemMaterialDark' : 'systemMaterialLight'}
          >
            {entries.map((entry, index) => (
              <RawPressable key={entry.action} onPress={() => run(entry.action)}>
                <Row
                  align="center"
                  justify="space-between"
                  style={{
                    height: MENU_ROW_HEIGHT,
                    paddingHorizontal: theme.spacing.lg,
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: theme.color.separator,
                  }}
                >
                  <Text
                    variant="body"
                    tint={entry.destructive ? theme.color.danger : theme.color.text}
                  >
                    {entry.title}
                  </Text>
                  <Icon
                    name={entry.symbol}
                    size={17}
                    tint={entry.destructive ? theme.color.danger : theme.color.text}
                  />
                </Row>
              </RawPressable>
            ))}
          </BlurView>
        </View>
      </Animated.View>
    </Modal>
  );
}
