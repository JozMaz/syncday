import { deviceTimeZone, inviteMessage, todayIn, weekdayMask, type EventPolicy } from '@scheduler/core';
import { Share } from 'react-native';
import { createActivity, createRule } from '@/db';
import { createGroup, inviteToGroup, updateGroup } from '@/sync';

export interface GroupSetup {
  name: string;
  policy: EventPolicy;
  emails: string[];
  /** The club template: practice every Tuesday and Thursday at six. */
  practice: boolean;
}

/**
 * Creates a group ready to use: its rules, a first recurring event if asked
 * for, and an invitation per address, each handed to the share sheet since the
 * link may be the only way it reaches anyone.
 */
export async function createGroupSetup({ name, policy, emails, practice }: GroupSetup) {
  const group = await createGroup(name);
  if (policy !== group.eventPolicy) await updateGroup(group.id, { eventPolicy: policy });
  if (practice) await addWeeklyPractice(group.id);

  for (const email of emails) {
    const invite = await inviteToGroup(group.id, email, 'member');
    await Share.share({
      message: inviteMessage(invite.groupName, invite.link, invite.invitedByName),
    }).catch(() => undefined);
  }
  return group;
}

async function addWeeklyPractice(groupId: string) {
  const activity = await createActivity({
    name: 'Practice',
    symbol: 'figure.run',
    color: 'teal',
    defaultDurationMin: 90,
    groupId,
  });
  if (!activity) return;
  await createRule({
    activityId: activity.id,
    title: null,
    notes: null,
    startMinute: 18 * 60,
    durationMin: 90,
    freq: 'weekly',
    detailScope: 'series',
    interval: 1,
    byWeekday: weekdayMask(2, 4),
    byMonthDay: null,
    startDate: todayIn(deviceTimeZone()),
    untilDate: null,
    priority: 'none',
    assigneeId: null,
    groupId,
  });
}
