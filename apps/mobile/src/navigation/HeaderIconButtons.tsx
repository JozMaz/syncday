import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme';
import { Icon } from '@/ui';
import type { HeaderAction } from './headerActions.types';

const TOUCH = 48;
const RIPPLE_RADIUS = 20;

/** Icon-only action bar buttons with a round ripple, the way Android toolbars carry actions. */
export function HeaderIconButtons({ actions }: { actions: HeaderAction[] }) {
  const theme = useTheme();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {actions.map((action) => (
        <Pressable
          key={action.label}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityState={{ disabled: action.disabled }}
          disabled={action.disabled}
          onPress={action.onPress}
          android_ripple={{ color: theme.color.ripple, borderless: true, radius: RIPPLE_RADIUS }}
          style={{
            width: TOUCH,
            height: TOUCH,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: action.disabled ? 0.38 : 1,
          }}
        >
          <Icon
            name={action.sf}
            size={20}
            tint={action.tintColor ?? (action.variant === 'prominent' ? theme.color.accent : theme.color.text)}
          />
        </Pressable>
      ))}
    </View>
  );
}
