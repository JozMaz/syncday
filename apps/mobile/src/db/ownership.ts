/**
 * Whether the schedule on this device has to go before another account uses it.
 *
 * Kept free of the database so it can be tested on its own, and because the
 * rule is the interesting part: the stored owner lives with the data rather
 * than in app storage, since the two can be cleared separately. Lose the record
 * while the rows survive and the next account silently adopts somebody else's
 * schedule — which is how one account ends up unable to edit "its own"
 * activities, the server refusing every push.
 */
export function shouldWipeFor(
  storedOwner: string | null,
  hasData: boolean,
  incoming: string,
): boolean {
  if (storedOwner === incoming) return false;
  if (storedOwner !== null) return true;
  return hasData;
}
