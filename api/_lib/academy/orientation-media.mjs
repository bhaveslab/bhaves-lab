import { get } from '@vercel/blob';
import { pipeline } from 'node:stream/promises';

const orientationVideos = new Map([
  ['ac-000', 'academy/ac-000-welcome.mp4'],
  ['ac-001', 'academy/ac-001-tour-dialogue-v2.mp4'],
  ['ac-002', 'academy/ac-002-outro.mp4'],
]);

// Orientation is available inside the Vercel-protected preview. Paid lesson
// media continues through the student session and entitlement checks.
export async function serveOrientationMedia(req, res, env = process.env) {
  if (env.VERCEL_ENV !== 'preview') return res.status(404).end();
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  const pathname = orientationVideos.get(req.query?.video);
  if (!pathname) return res.status(404).end();

  try {
    const range = req.headers.range;
    const result = await get(pathname, {
      access: 'private',
      token: env.EBOOK_BLOB_READ_WRITE_TOKEN,
      storeId: env.BLOB_STORE_ID,
      oidcToken: env.VERCEL_OIDC_TOKEN,
      headers: range ? { Range: range } : undefined,
    });
    if (!result?.stream) return res.status(404).end();
    if (result.blob.contentType !== 'video/mp4') {
      await result.stream.cancel();
      return res.status(502).end();
    }
    for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
      const value = result.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    // This Blob SDK version reports successful reads as 200 even for ranges.
    res.status(result.headers.has('content-range') ? 206 : 200);
    await pipeline(result.stream, res);
  } catch (error) {
    if (res.destroyed || res.headersSent) return;
    if (error.message?.startsWith('Vercel Blob: Failed to fetch blob: 416')) {
      return res.status(416).end();
    }
    console.error('Academy orientation media operation failed');
    return res.status(503).end();
  }
}
