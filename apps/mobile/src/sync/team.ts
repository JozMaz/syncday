import type { BusyBlock, LocalDate } from '@scheduler/core';
import { authedRequest } from './client';

export interface MemberAvailability {
  userId: string;
  shareBusy: boolean;
  busy: BusyBlock[];
}

export interface MemberProgressCounts {
  userId: string;
  planned: number;
  done: number;
  missed: number;
}

export function fetchAvailability(groupId: string, date: LocalDate) {
  return authedRequest<{ date: LocalDate; members: MemberAvailability[] }>(
    `/v1/groups/${groupId}/availability?date=${date}`,
  );
}

export function fetchTeamProgress(groupId: string, from: LocalDate, to: LocalDate) {
  return authedRequest<{ members: MemberProgressCounts[] }>(
    `/v1/groups/${groupId}/progress?from=${from}&to=${to}`,
  );
}

export function setShareBusy(groupId: string, shareBusy: boolean) {
  return authedRequest<{ shareBusy: boolean }>(`/v1/groups/${groupId}/sharing`, {
    method: 'PATCH',
    body: JSON.stringify({ shareBusy }),
  });
}
