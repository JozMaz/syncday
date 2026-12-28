'use client';

import { useCallback } from 'react';
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  EmptyDayNudge,
  EventReminderTexts,
  FeedbackFilter,
  FeedbackPage,
  FeedbackStatus,
  Promos,
  PromoDuration,
  StatRange,
  Stats,
  UserDetail,
  UserPage,
  UserSort,
} from './types';

/** Keeps the last range on screen while the next one loads, so the charts never blank out. */
export const useStats = (days: StatRange) =>
  useQuery({
    queryKey: ['stats', days],
    queryFn: () => api<Stats>(`/admin/stats?days=${days}`),
    placeholderData: keepPreviousData,
  });

export function useUsers(search: string, sort: UserSort) {
  return useInfiniteQuery({
    queryKey: ['users', search, sort],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ sort });
      if (search) params.set('q', search);
      if (pageParam) params.set('cursor', pageParam);
      return api<UserPage>(`/admin/users?${params}`);
    },
    getNextPageParam: (page) => page.nextCursor,
    placeholderData: keepPreviousData,
    refetchInterval: sort === 'seen' ? 30_000 : false,
  });
}

/** Whoever used the app last, kept fresh so "now" stays now. */
export const useRecentUsers = () =>
  useQuery({
    queryKey: ['users', 'recent'],
    queryFn: () => api<UserPage>('/admin/users?sort=seen'),
    refetchInterval: 30_000,
  });

const userQuery = (id: string) => ({
  queryKey: ['user', id],
  queryFn: () => api<UserDetail>(`/admin/users/${encodeURIComponent(id)}`),
  staleTime: 20_000,
});

export const useUser = (id: string) => useQuery(userQuery(id));

/** Fetches a person ahead, so the sheet opens or steps to them with everything already there. */
export function usePrefetchUser() {
  const client = useQueryClient();
  return useCallback((id: string) => void client.prefetchQuery(userQuery(id)), [client]);
}

export const usePromos = () => useQuery({ queryKey: ['promos'], queryFn: () => api<Promos>('/admin/promos') });

/** Granting or taking back free Pro changes the person, the lists and the totals alike. */
export function usePromoMutation(userId: string) {
  const client = useQueryClient();
  const settle = () => client.invalidateQueries();

  const grant = useMutation({
    mutationFn: (duration: PromoDuration) =>
      api(`/admin/users/${encodeURIComponent(userId)}/promo`, {
        method: 'POST',
        body: JSON.stringify({ duration }),
      }),
    onSettled: settle,
  });

  const revoke = useMutation({
    mutationFn: () => api(`/admin/users/${encodeURIComponent(userId)}/promo`, { method: 'DELETE' }),
    onSettled: settle,
  });

  return { grant, revoke };
}

export const useFeedback = (filter: FeedbackFilter) =>
  useQuery({
    queryKey: ['feedback', filter],
    queryFn: () => api<FeedbackPage>(`/admin/feedback?status=${filter}`),
    placeholderData: keepPreviousData,
  });

/** Moving a message between new and done changes every list and its counts. */
export function useFeedbackStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: FeedbackStatus }) =>
      api(`/admin/feedback/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSettled: () => client.invalidateQueries({ queryKey: ['feedback'] }),
  });
}

/** Counting someone in or out changes every number, so everything is fetched again. */
export function useStatsMutation(userId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (counted: boolean) =>
      api(`/admin/users/${encodeURIComponent(userId)}/stats`, { method: 'PATCH', body: JSON.stringify({ counted }) }),
    onSettled: () => client.invalidateQueries(),
  });
}

const NUDGE_PATH = '/admin/config/empty-day-nudge';

export const useEmptyDayNudge = () =>
  useQuery({ queryKey: ['emptyDayNudge'], queryFn: () => api<EmptyDayNudge>(NUDGE_PATH) });

export function useSaveEmptyDayNudge() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (value: EmptyDayNudge) => api<EmptyDayNudge>(NUDGE_PATH, { method: 'PUT', body: JSON.stringify(value) }),
    onSuccess: (saved) => client.setQueryData(['emptyDayNudge'], saved),
  });
}

const REMINDER_PATH = '/admin/config/event-reminder';

export const useEventReminderTexts = () =>
  useQuery({ queryKey: ['eventReminderTexts'], queryFn: () => api<EventReminderTexts>(REMINDER_PATH) });

export function useSaveEventReminderTexts() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (value: EventReminderTexts) =>
      api<EventReminderTexts>(REMINDER_PATH, { method: 'PUT', body: JSON.stringify(value) }),
    onSuccess: (saved) => client.setQueryData(['eventReminderTexts'], saved),
  });
}
