import { commonFreeSlots, formatRange, type LocalDate } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView } from 'react-native';
import { useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, FormBlock, FormGroup, Pressable, Row, Section, Segmented, Text } from '@/ui';
import type { MemberAvailability } from '@/sync';

const LENGTHS = ['30', '60', '90'] as const;

interface Props {
  groupId: string;
  date: LocalDate;
  members: MemberAvailability[];
}

/** Pick people and a length; the free stretches they share come up as tappable times. */
export function FindTime({ groupId, date, members }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const profiles = useProfiles();
  const [picked, setPicked] = useState<Set<string>>(() => new Set(members.map((m) => m.userId)));
  const [length, setLength] = useState<(typeof LENGTHS)[number]>('60');

  const slots = useMemo(
    () =>
      commonFreeSlots(
        members.filter((m) => picked.has(m.userId)).map((m) => m.busy),
        { minMinutes: Number(length) },
      ).slice(0, 6),
    [members, picked, length],
  );

  const toggle = (userId: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });

  return (
    <Section title={t('team.findTime')} footer={t('team.findTimeFooter')}>
      <FormGroup>
        <FormBlock title={t('team.who')}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Row gap="sm">
              {members.map((member) => {
                const on = picked.has(member.userId);
                return (
                  <Pressable
                    key={member.userId}
                    onPress={() => toggle(member.userId)}
                    haptic="selection"
                    scaleOnPress
                    dimOnPress={false}
                    style={{
                      borderRadius: theme.radius.pill,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      backgroundColor: on ? theme.color.accent : theme.color.surfaceSunken,
                    }}
                  >
                    <Text variant="callout" tint={on ? theme.color.onAccent : theme.color.text}>
                      {profiles.nameOf(member.userId)}
                    </Text>
                  </Pressable>
                );
              })}
            </Row>
          </ScrollView>
        </FormBlock>
        <FormBlock title={t('team.howLong')}>
          <Segmented
            options={LENGTHS.map((value) => ({ value, label: `${value} min` }))}
            value={length}
            onChange={setLength}
          />
        </FormBlock>
        <FormBlock>
          <Column gap="sm">
            {slots.length === 0 ? (
              <Text variant="callout" color="secondary">
                {t('team.noTime')}
              </Text>
            ) : (
              slots.map((slot) => (
                <Pressable
                  key={slot.startMinute}
                  haptic="light"
                  scaleOnPress
                  onPress={() =>
                    router.push({
                      pathname: '/event/new',
                      params: { date, startMinute: String(slot.startMinute), groupId },
                    })
                  }
                  style={{
                    borderRadius: theme.radius.md,
                    padding: theme.spacing.md,
                    backgroundColor: theme.color.accentSoft,
                  }}
                >
                  <Text variant="headline" color="accent">
                    {formatRange(slot.startMinute, Math.min(slot.endMinute, slot.startMinute + Number(length)))}
                  </Text>
                </Pressable>
              ))
            )}
          </Column>
        </FormBlock>
      </FormGroup>
    </Section>
  );
}
