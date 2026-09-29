import { EVENT_POLICIES, type EventPolicy } from '@scheduler/core';
import type { TranslationKey } from '@/i18n';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { AnimatedCheck, Column, FormGroup, Icon, Pressable, Row, ROW_INSET, Section, Text } from '@/ui';

const COPY: Record<EventPolicy, { symbol: string; title: TranslationKey; body: TranslationKey }> = {
  everyone: { symbol: 'person.3.fill', title: 'newGroup.policyEveryone', body: 'newGroup.policyEveryoneBody' },
  editors: { symbol: 'person.badge.key.fill', title: 'newGroup.policyEditors', body: 'newGroup.policyEditorsBody' },
  owner: { symbol: 'crown.fill', title: 'newGroup.policyOwner', body: 'newGroup.policyOwnerBody' },
};

const ORDER: readonly EventPolicy[] = ['everyone', 'editors', 'owner'];

interface Props {
  value: EventPolicy;
  onChange: (policy: EventPolicy) => void;
}

/** Who may add events, spelled out rather than squeezed into a switch. */
export function PolicyChoice({ value, onChange }: Props) {
  const theme = useTheme();

  return (
    <Section title={t('groups.policyTitle')} footer={t('newGroup.policyFooter')}>
      <FormGroup>
        {ORDER.filter((policy) => EVENT_POLICIES.includes(policy)).map((policy) => (
          <Pressable key={policy} onPress={() => onChange(policy)} haptic="selection" dimOnPress={false}>
            <Row gap="md" align="center" style={{ paddingHorizontal: ROW_INSET, paddingVertical: theme.spacing.lg }}>
              <Icon name={COPY[policy].symbol} size={18} tint={theme.color.accentText} />
              <Column gap="xs" style={{ flex: 1 }}>
                <Text variant="headline">{t(COPY[policy].title)}</Text>
                <Text variant="caption" color="secondary">
                  {t(COPY[policy].body)}
                </Text>
              </Column>
              <AnimatedCheck done={value === policy} size={22} />
            </Row>
          </Pressable>
        ))}
      </FormGroup>
    </Section>
  );
}
