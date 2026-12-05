import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { hash, redeem, identity, cookieName, readSession } from '../api/_lib/academy/access.mjs';

test('private Academy invitations, roles, expiry, and session isolation', async () => {
  const { PGlite } = await import(process.env.PGLITE_TEST_MODULE);
  const db = new PGlite();
  try {
    await db.exec(await readFile(new URL('../db/academy.sql', import.meta.url), 'utf8'));
    const pool = { async query(sql, args) {
      const result = await db.query(sql, args);
      return { rows: result.rows, rowCount: result.rows.length };
    }};
    const secret = () => randomBytes(32).toString('base64url');
    for (const role of ['student', 'operator']) {
      const { rows: [account] } = await db.query('INSERT INTO academy.account(role) VALUES ($1) RETURNING id', [role]);
      const invitation = secret();
      await db.query("INSERT INTO academy.invitation VALUES ($1,$2,now()+interval '1 hour',NULL)", [hash(invitation), account.id]);
      assert.equal(await redeem(pool, secret()), null);
      const session = await redeem(pool, invitation);
      assert.ok(session);
      assert.equal(await redeem(pool, invitation), null);
      assert.equal(readSession('discovery=' + session), null);
      const digest = readSession(cookieName + '=' + session);
      assert.deepEqual(await identity(pool, digest), { id: account.id, role });
      await db.query('UPDATE academy.account SET disabled=true WHERE id=$1', [account.id]);
      assert.equal(await identity(pool, digest), null);
      await db.query('UPDATE academy.account SET disabled=false WHERE id=$1', [account.id]);
      await db.query('UPDATE academy.session SET expires_at=now() WHERE digest=$1', [digest]);
      assert.equal(await identity(pool, digest), null);
    }
  } finally { await db.close(); }
});
