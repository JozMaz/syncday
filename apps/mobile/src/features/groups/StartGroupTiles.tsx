import { ACCOUNT_PROFILES } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { TYPE_COPY } from '@/features/onboarding/accountTypeCopy';
import { usePaywall } from '@/features/premium';
import { t, type TranslationKey } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Icon, Pressable, ProBadge, Row, Text } from '@/ui';
import { GROUP_KINDS, type GroupKind } from './new/groupKinds';

const HINT: Record<GroupKind, TranslationKey> = {
  family: 'groups.hintFamily',
  business: 'groups.hintBusiness',
  group: 'groups.hintGroup',
};

/** One tap to a group of the right kind, already set up the way that kind usually runs. */
export function StartGroupTiles({ canCreate }: { canCreate: boolean }) {
  const theme = useTheme();
  const router = useRouter();
  const openPaywall = usePaywall();

  const start = (kind: GroupKind) =>
    canCreate ? router.push({ pathname: '/group/new', params: { kind } }) : openPaywall('largeGroups');

  return (
    <Row gap="sm">
      {GROUP_KINDS.map((kind) => {
        const ramp = theme.ramp(ACCOUNT_PROFILES[kind].color);
        return (
          <Pressable
            key={kind}
            haptic="light"
            scaleOnPress
            dimOnPress={false}
            onPress={() => start(kind)}
            accessibilityRole="button"
            accessibilityLabel={t(TYPE_COPY[kind].title)}
            style={{
              flex: 1,
              borderRadius: theme.radius.lg,
              backgroundColor: theme.color.surface,
              paddingVertical: theme.spacing.lg,
              paddingHorizontal: theme.spacing.sm,
            }}
          >
            <Column gap="sm" align="center">
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: ramp.soft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={ACCOUNT_PROFILES[kind].symbol} size={19} tint={ramp.text} />
                <View
                  style={{
                    position: 'absolute',
                    right: -4,
                    bottom: -4,
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: ramp.base,
                    borderWidth: 2,
                    borderColor: theme.color.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name="plus" size={9} weight="bold" tint={ramp.onBase} />
                </View>
              </View>
              <Text variant="callout">{t(TYPE_COPY[kind].title)}</Text>
              <Text variant="caption" color="secondary" align="center" numberOfLines={2}>
                {t(HINT[kind])}
              </Text>
              {canCreate ? null : <ProBadge />}
            </Column>
          </Pressable>
        );
      })}
    </Row>
  );
}
