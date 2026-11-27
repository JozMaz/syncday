'use client';

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { Promos, PromoDuration, StatRange, Stats, UserDetail, UserPage } from './types';

/** Keeps the last range on screen while the next one loads, so the charts never blank out. */
export const useStats = (days: StatRange) =>
  useQuery({
    queryKey: ['stats', days],
    queryFn: () => api<Stats>(`/admin/stats?days=${days}`),
    placeholderData: keepPreviousData,
  });

export function useUsers(search: string) {
  return useInfiniteQuery({
    queryKey: ['users', search],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (pageParam) params.set('cursor', pageParam);
      return api<UserPage>(`/admin/users?${params}`);
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}

export const useUser = (id: string | null) =>
  useQuery({
    queryKey: ['user', id],
    queryFn: () => api<UserDetail>(`/admin/users/${encodeURIComponent(id!)}`),
    enabled: id !== null,
  });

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
