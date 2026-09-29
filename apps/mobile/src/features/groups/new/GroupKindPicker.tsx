import { ACCOUNT_PROFILES } from '@scheduler/core';
import { View } from 'react-native';
import { TYPE_COPY } from '@/features/onboarding/accountTypeCopy';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Icon, Pressable, Row, Section, Text } from '@/ui';
import { GROUP_KINDS, type GroupKind } from './groupKinds';

interface Props {
  value: GroupKind;
  onChange: (kind: GroupKind) => void;
}

export function GroupKindPicker({ value, onChange }: Props) {
  const theme = useTheme();

  return (
    <Section title={t('newGroup.kind')}>
      <Row gap="sm">
        {GROUP_KINDS.map((kind) => {
          const ramp = theme.ramp(ACCOUNT_PROFILES[kind].color);
          const selected = kind === value;
          return (
            <Pressable
              key={kind}
              onPress={() => onChange(kind)}
              haptic="selection"
              scaleOnPress
              dimOnPress={false}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={{
                flex: 1,
                borderRadius: theme.radius.lg,
                paddingVertical: theme.spacing.lg,
                backgroundColor: selected ? ramp.soft : theme.color.surface,
                borderWidth: selected ? 2 : 1,
                borderColor: selected ? ramp.base : theme.color.separator,
              }}
            >
              <Column gap="sm" align="center">
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: selected ? ramp.base : ramp.soft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon
                    name={ACCOUNT_PROFILES[kind].symbol}
                    size={18}
                    tint={selected ? ramp.onBase : ramp.text}
                    effect="bounce"
                    trigger={selected}
                  />
                </View>
                <Text variant="callout" tint={selected ? ramp.text : theme.color.text}>
                  {t(TYPE_COPY[kind].title)}
                </Text>
              </Column>
            </Pressable>
          );
        })}
      </Row>
    </Section>
  );
}
