import type { UserSort } from './api/types';

/** The users page with one person's sheet open, from anywhere in the admin. */
export function userHref(id: string, sort?: UserSort): string {
  const params = new URLSearchParams();
  if (sort && sort !== 'joined') params.set('sort', sort);
  params.set('user', id);
  return `/users?${params}`;
}
