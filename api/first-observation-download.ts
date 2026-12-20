import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  try {
    const pdf = await readFile(join(process.cwd(), 'public', 'guides', 'the-first-observation.pdf'));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="the-first-observation.pdf"');
    res.setHeader('Content-Length', String(pdf.byteLength));
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'HEAD') return res.status(200).end();
    res.once('finish', () => {
      if (res.statusCode === 200) console.info(JSON.stringify({
        event: 'first_observation_pdf_served',
        status: 200,
        bytes: pdf.byteLength,
        at: new Date().toISOString(),
      }));
    });
    return res.status(200).end(pdf);
  } catch (error) {
    console.error('first_observation_pdf_unavailable', error instanceof Error ? error.message : 'Unknown error');
    return res.status(503).end('The guide is temporarily unavailable.');
  }
}
