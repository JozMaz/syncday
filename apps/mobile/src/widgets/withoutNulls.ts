/**
 * Widget props travel to the extension through shared UserDefaults, which only
 * holds property-list values: a `null` anywhere makes the whole write throw.
 * Dropping those keys is safe because the layouts treat missing as empty.
 */
export function withoutNulls<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withoutNulls) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entry]) => entry !== null && entry !== undefined)
        .map(([key, entry]) => [key, withoutNulls(entry)]),
    ) as T;
  }
  return value;
}
