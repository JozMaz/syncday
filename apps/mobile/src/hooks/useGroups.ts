import {
  accessLookup,
  canWriteEvents,
  type AccessLookup,
  type Group,
  type GroupAccess,
  type GroupMember,
} from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import {
  activeGroupMembersQuery,
  activeGroupsQuery,
  toGroup,
  toGroupMember,
} from '@/db';
import { useViewerId } from '@/sync';

export interface GroupSummary {
  group: Group;
  access: GroupAccess;
  memberCount: number;
}

export interface GroupsState {
  groups: GroupSummary[];
  /** Only the groups the viewer may actually add events to. */
  writable: GroupSummary[];
  members: GroupMember[];
  access: AccessLookup;
  byId: Map<string, GroupSummary>;
}

export function useGroups(): GroupsState {
  const viewerId = useViewerId();
  const { data: groupRows } = useLiveQuery(activeGroupsQuery);
  const { data: memberRows } = useLiveQuery(activeGroupMembersQuery);

  return useMemo(() => {
    const members = (memberRows ?? []).map(toGroupMember);
    const mine = new Map(
      members.filter((member) => member.userId === viewerId).map((m) => [m.groupId, m]),
    );

    const counts = new Map<string, number>();
    for (const member of members) {
      counts.set(member.groupId, (counts.get(member.groupId) ?? 0) + 1);
    }

    const groups: GroupSummary[] = [];
    for (const row of groupRows ?? []) {
      const group = toGroup(row);
      const membership = mine.get(group.id);
      if (!membership) continue;

      groups.push({
        group,
        access: { groupId: group.id, policy: group.eventPolicy, role: membership.role },
        memberCount: counts.get(group.id) ?? 1,
      });
    }

    groups.sort((a, b) => a.group.name.localeCompare(b.group.name));

    return {
      groups,
      writable: groups.filter((summary) => canWriteEvents(summary.access)),
      members,
      access: accessLookup(groups.map((summary) => summary.access)),
      byId: new Map(groups.map((summary) => [summary.group.id, summary])),
    };
  }, [groupRows, memberRows, viewerId]);
}
