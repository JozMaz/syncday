import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { users } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { badRequest, notFound } from '../lib/errors';
import { toAccount } from './auth';

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Objects are keyed randomly rather than by user id, so knowing who somebody is
 * does not hand you their photo. The key lives in `users.avatar_url`.
 */
function newKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const objectPath = (key: string) => `/v1/avatars/${key}`;

const keyFromPath = (url: string | null): string | null => {
  const match = url?.match(/^\/v1\/avatars\/([0-9a-f]{32})$/);
  return match ? match[1]! : null;
};

export const avatarRoutes = new Hono<AppBindings>()
  /** Unauthenticated on purpose: the random key is the capability, the way a
   *  provider's own photo URL is. Anything else breaks <Image> once the access
   *  token rotates. */
  .get('/avatars/:key', async (c) => {
    const key = c.req.param('key');
    if (!/^[0-9a-f]{32}$/.test(key)) throw notFound('No such image');

    const object = await c.env.AVATARS.get(`avatars/${key}`);
    if (!object) throw notFound('No such image');

    return new Response(object.body, {
      headers: {
        'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
        ETag: object.httpEtag,
      },
    });
  })

  .put('/me/avatar', requireAuth, async (c) => {
    const contentType = c.req.header('Content-Type')?.split(';')[0]?.trim() ?? '';
    if (!ALLOWED.has(contentType)) throw badRequest('That image format is not supported');

    const body = await c.req.arrayBuffer();
    if (body.byteLength === 0) throw badRequest('The image is empty');
    if (body.byteLength > MAX_BYTES) throw badRequest('That image is too large');

    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing) throw notFound('User not found');

    const key = newKey();
    await c.env.AVATARS.put(`avatars/${key}`, body, {
      httpMetadata: { contentType },
    });

    const [updated] = await db
      .update(users)
      .set({ avatarUrl: objectPath(key), updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();

    // Only once the new one is safely in place, and only if we own the old one:
    // a provider's photo lives on their servers, not in the bucket.
    const previous = keyFromPath(existing.avatarUrl);
    if (previous && previous !== key) {
      await c.env.AVATARS.delete(`avatars/${previous}`).catch(() => undefined);
    }

    return c.json(toAccount(updated!));
  });
