import { readQuestionnaires } from '../api/_lib/discovery/questionnaires.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const { rewrites } = JSON.parse(await read('vercel.json'));
const fallback = rewrites.findIndex(rule => rule.source === '/(.*)');

test('private entries and API take precedence over the public homepage', async () => {
  assert.ok(fallback >= 0);
  const routes = rewrites.slice(0, fallback);
  for (const path of ['/console', '/admin/discovery', '/discovery/invite', '/i']) {
    assert.equal(routes.find(rule => rule.source === path)?.destination, '/discovery', path);
  }
  assert.equal(routes.find(rule => rule.source === '/api/discovery/:action')?.destination,
    '/api/discovery-handler?action=:action');
  await read('api/discovery-handler.ts');
  const html = await read('public/discovery.html');
  for (const [, asset] of html.matchAll(/(?:src|href)="(\/discovery-assets\/[^"]+)"/g)) {
    await read('public' + asset);
  }
});

test('each approved language has five sections and 25 questions', async () => {
  const questionnaire = readQuestionnaires().v2;
  assert.deepEqual(Object.keys(questionnaire).sort(), ['ar', 'en', 'es', 'fr', 'zh']);
  for (const { sections } of Object.values(questionnaire)) {
    assert.equal(sections.length, 5);
    assert.equal(sections.flatMap(section => section.questions).length, 25);
  }
});

test('public Discovery assets contain no questionnaire prompts', async () => {
  const { readdir } = await import('node:fs/promises');
  const assets = await readdir(new URL('../public/discovery-assets/', import.meta.url));
  const publicText = [await read('public/discovery.html'), ...await Promise.all(
    assets.map(file => read('public/discovery-assets/' + file))
  )].join('\n');
  const { v1, v2 } = readQuestionnaires();
  for (const sections of [...Object.values(v1), ...Object.values(v2).map(q => q.sections)]) {
    for (const question of sections.flatMap(section => section.questions)) {
      assert.ok(!publicText.includes(question), 'Private prompt found in a public asset');
    }
  }
});
