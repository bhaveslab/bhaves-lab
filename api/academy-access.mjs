import pg from 'pg';
import Stripe from 'stripe';
import { startCheckout, entitled, readProgress, advance, steps, lesson } from './_lib/academy/course.mjs';
import { readJournal, saveJournal, journalComplete } from './_lib/academy/assignment.mjs';
import { cookieName, identity, readSession, redeem } from './_lib/academy/access.mjs';
let pool;
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const url = process.env.ACADEMY_PREVIEW_DATABASE_URL;
  const origin = process.env.ACADEMY_PREVIEW_ORIGIN || (process.env.VERCEL_URL && 'https://' + process.env.VERCEL_URL);
  if (process.env.VERCEL_ENV !== 'preview' || !url || !origin) return res.status(404).end();
  pool ??= new pg.Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 5000 });
  const cookie = readSession(req.headers.cookie);
  try {
    const action = req.query?.action;
    if (action) {
      const user = await identity(pool, cookie);
      if (!user) return res.status(401).end();
      if (action === 'report' && req.method === 'GET') {
        if (user.role !== 'operator') return res.status(403).end();
        const {rows} = await pool.query('SELECT * FROM academy.operational_summary');
        return res.json(rows[0]);
      }
      if (user.role !== 'student') return res.status(403).end();
      if (req.method !== 'GET' && req.headers.origin !== origin) return res.status(403).end();
      const key = process.env.ACADEMY_STRIPE_TEST_KEY;
      if (!key?.startsWith('sk_test_') && !key?.startsWith('rk_test_')) return res.status(503).end();
      const stripe = new Stripe(key);
      if (action === 'checkout' && req.method === 'POST') {
        if (await entitled(pool,stripe,user)) return res.status(409).end();
        return res.json({url:await startCheckout(pool,stripe,user,origin)});
      }
      if (!['lesson','progress','media','assignment'].includes(action)) return res.status(404).end();
      if (!(await entitled(pool,stripe,user))) return res.status(403).end();
      if (action === 'assignment') {
        if (req.method === 'GET') return res.json(await readJournal(pool,user));
        if (req.method !== 'POST') return res.status(405).end();
        const result=await saveJournal(pool,user,req.body);
        return result.status===200?res.json(result.journal):res.status(result.status).end();
      }
      if (action === 'progress' && req.method === 'POST') {
        if (req.body?.step===2 && !journalComplete(await readJournal(pool,user))) return res.status(409).end();
        if (!(await advance(pool,user,req.body?.step))) return res.status(400).end();
      } else if (req.method !== 'GET') return res.status(405).end();
      const progress = await readProgress(pool,user);
      if (action === 'media') {
        const video = process.env.ACADEMY_PRIVATE_VIDEO_URL;
        if (!video) return res.status(404).end();
        const range = req.headers.range;
        const upstream = await fetch(video,{headers:range?{Range:range}:{},redirect:'error'});
        if (![200,206].includes(upstream.status) || !upstream.headers.get('content-type')?.startsWith('video/')) return res.status(502).end();
        for(const name of ['content-type','content-length','content-range','accept-ranges']) {
          const value=upstream.headers.get(name);
          if(value) res.setHeader(name,value);
        }
        res.status(upstream.status);
        const { pipeline } = await import('node:stream/promises');
        await pipeline(upstream.body,res);
        return;
      }
      return res.json({...progress,title:steps[progress.step],instruction:lesson[progress.step],hasVideo:Boolean(process.env.ACADEMY_PRIVATE_VIDEO_URL)});
    }
    if (req.method === 'GET') {
      const user = await identity(pool, cookie);
      return user ? res.status(200).json({ role: user.role }) : res.status(401).end();
    }
    if (req.headers.origin !== origin) return res.status(403).end();
    const attributes = '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=';
    if (req.method === 'DELETE') {
      if (cookie) await pool.query('DELETE FROM academy.session WHERE digest = $1', [cookie]);
      res.setHeader('Set-Cookie', cookieName + '=' + attributes + '0');
      return res.status(204).end();
    }
    if (req.method !== 'POST') return res.status(405).end();
    const secret = await redeem(pool, req.body?.invitation);
    if (!secret) return res.status(403).end();
    res.setHeader('Set-Cookie', cookieName + '=' + secret + attributes + '28800');
    return res.status(204).end();
  } catch {
    console.error('Academy preview access operation failed');
    return res.status(503).end();
  }
}
