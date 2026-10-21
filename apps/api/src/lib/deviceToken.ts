import { z } from 'zod';

/** An APNs device token as hex. Apple says not to assume a length, only an upper bound. */
export const deviceToken = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[0-9a-f]{64,200}$/);
