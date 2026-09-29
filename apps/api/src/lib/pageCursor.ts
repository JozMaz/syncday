export const PULL_PAGE_SIZE = 1000;

interface Stamped {
  updatedAt: Date;
}

export interface Page<T> {
  rows: T[];
  /** Set when the table had more than a page; the next pull resumes from it. */
  resumeAfter: Date | null;
}

/**
 * Cuts a page so the next pull, which asks for rows strictly newer than the
 * cursor, cannot skip rows that share the last timestamp. `rows` is fetched
 * with one extra row to tell a full page from a truncated one.
 */
export function cutPage<T extends Stamped>(rows: T[], size = PULL_PAGE_SIZE): Page<T> {
  if (rows.length <= size) return { rows, resumeAfter: null };

  const page = rows.slice(0, size);
  const boundary = rows[size]!.updatedAt.getTime();
  const whole = page.filter((row) => row.updatedAt.getTime() < boundary);

  // A whole page stamped in the same millisecond cannot be split; take it and move on.
  const kept = whole.length > 0 ? whole : page;
  return { rows: kept, resumeAfter: kept[kept.length - 1]!.updatedAt };
}
