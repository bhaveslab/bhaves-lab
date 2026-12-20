import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const routes = ['booking', 'booking-webhook', 'clarity-access'];
const output = '.qa/retired-booking';
execFileSync(process.execPath, [
  'node_modules/typescript/bin/tsc', '--strict', '--skipLibCheck',
  '--target', 'ES2020', '--module', 'NodeNext', '--moduleResolution', 'NodeNext',
  '--rootDir', 'api', '--outDir', output, ...routes.map(name => 'api/' + name + '.ts'),
], { stdio: 'inherit' });

for (const route of routes) {
  const { default: handler } = await import(pathToFileURL(resolve(output, route + '.js')));
  for (const method of ['GET', 'POST', 'OPTIONS']) {
    const headers = new Map();
    const res = {
      setHeader(key, value) { headers.set(key, value); },
      status(code) { this.code = code; return this; },
      json(body) { this.body = body; return this; },
    };
    await handler({ method, query: { paid: 'true' } }, res);
    assert.equal(res.code, 410);
    assert.deepEqual(res.body, { error: 'This endpoint is no longer available.' });
    assert.match(headers.get('Cache-Control'), /no-store/);
  }
}
console.log('Verified retirement of three public endpoints across nine route/method combinations.');
