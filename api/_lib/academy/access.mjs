import { createHash, randomBytes } from 'node:crypto';

export const cookieName = '__Host-academy';
export const hash = (value) => createHash('sha256').update(value).digest('hex');
export function readSession(cookie = '') {
  const value = cookie.split(';').map(part => part.trim()).find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? hash(value) : null;
}
export async function redeem(pool, token) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const secret = randomBytes(32).toString('base64url');
  const result = await pool.query(`
    WITH claimed AS (
      UPDATE academy.invitation i SET redeemed_at = now()
      FROM academy.account a
      WHERE i.digest = $1 AND i.account_id = a.id AND NOT a.disabled
        AND i.redeemed_at IS NULL AND i.expires_at > now()
      RETURNING i.account_id
    ) INSERT INTO academy.session (digest, account_id, expires_at)
      SELECT $2, account_id, now() + interval '8 hours' FROM claimed
      RETURNING account_id`, [hash(token), hash(secret)]);
  return result.rowCount === 1 ? secret : null;
}
export async function identity(pool, digest) {
  if (!digest) return null;
  const { rows } = await pool.query(`SELECT a.id, a.role FROM academy.session s
    JOIN academy.account a ON a.id = s.account_id
    WHERE s.digest = $1 AND s.expires_at > now() AND NOT a.disabled`, [digest]);
  return rows[0] ?? null;
}
