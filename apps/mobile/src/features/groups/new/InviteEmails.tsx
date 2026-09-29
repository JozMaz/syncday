import { isEmail } from '@scheduler/core';

import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { FormBlock, FormGroup, Icon, Input, LAYOUT, Pressable, Row, ROW_INSET, Section, Text } from '@/ui';

interface Props {
  emails: string[];
  onChange: (emails: string[]) => void;
  /** Seats left beside the owner under the owner's plan. */
  seats: number;
  maxPeople: number;
}

export function InviteEmails({ emails, onChange, seats, maxPeople }: Props) {
  const theme = useTheme();
  const set = (index: number, text: string) =>
    onChange(emails.map((value, i) => (i === index ? text : value)));
  const canAdd = emails.length < seats;

  return (
    <Section
      title={t('newGroup.invite')}
      footer={t('newGroup.inviteFooter', { max: maxPeople })}
    >
      <FormGroup>
        {emails.map((email, index) => (
          <Animated.View key={index} entering={FadeIn} exiting={FadeOut} layout={LAYOUT}>
            <FormBlock>
              <Row gap="md" align="center">
                <Icon
                  name={isEmail(email.trim()) ? 'checkmark.circle.fill' : 'envelope'}
                  size={18}
                  tint={isEmail(email.trim()) ? theme.ramp('green').base : theme.color.accent}
                  effect="pop"
                  trigger={isEmail(email.trim())}
                />
                <Input
                  value={email}
                  onChangeText={(text) => set(index, text)}
                  placeholder={t('groups.invitePlaceholder')}
                  placeholderTextColor={theme.color.textTertiary}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  style={{ ...theme.type.body, color: theme.color.text, flex: 1 }}
                />
                <Pressable hitSlop={10} haptic="light" onPress={() => onChange(emails.filter((_, i) => i !== index))}>
                  <Icon name="minus.circle.fill" size={18} tint={theme.color.textTertiary} />
                </Pressable>
              </Row>
            </FormBlock>
          </Animated.View>
        ))}
        {canAdd ? (
          <Pressable haptic="selection" onPress={() => onChange([...emails, ''])}>
            <Row gap="md" align="center" style={{ paddingHorizontal: ROW_INSET, paddingVertical: theme.spacing.lg }}>
              <Icon name="plus.circle.fill" size={18} tint={theme.color.accent} />
              <Text variant="body" color="accent">
                {t('newGroup.addPerson')}
              </Text>
            </Row>
          </Pressable>
        ) : null}
      </FormGroup>
    </Section>
  );
}
