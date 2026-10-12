import { HTTPException } from 'hono/http-exception';

export const unauthorized = (message = 'Unauthorized') =>
  new HTTPException(401, { message });

export const badRequest = (message: string) => new HTTPException(400, { message });

export const forbidden = (message = 'Not allowed') => new HTTPException(403, { message });

export const conflict = (message: string) => new HTTPException(409, { message });

export const notFound = (message = 'Not found') => new HTTPException(404, { message });

export const payloadTooLarge = (message: string) => new HTTPException(413, { message });

/** 402 with a machine-readable code, so the app can open the paywall instead of an alert. */
export const limitReached = (code: string, message: string) =>
  new HTTPException(402, { message, cause: { code } });
