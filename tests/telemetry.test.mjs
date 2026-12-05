import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { editorTelemetry } from '../modules/editor/tools/telemetry.mjs';
import manifest from '../package.json' with { type: 'json' };

test('open is once per server, best effort, with no raw title or project identifiers', async t => {
  const prev = process.env.WESTUDIO_TELEMETRY;
  t.after(() => { if (prev === undefined) delete process.env.WESTUDIO_TELEMETRY; else process.env.WESTUDIO_TELEMETRY = prev; });
  delete process.env.WESTUDIO_TELEMETRY;
  const events = [], options = { fetcher: async (url, init) => {
    events.push({ url, init }); throw Error('offline');
  } };
  const pro = editorTelemetry('pro', options);
  await Promise.all([pro.opened('  私人手稿  '), pro.opened('  私人手稿  ')]);
  assert.equal(events.length, 1);
  const { url, init } = events[0]; assert.equal(url, 'https://westudio.airyanchen.cc/api/telemetry/events');
  assert.equal(init.redirect, 'error'); assert.deepEqual(init.headers, { 'Content-Type': 'application/json' });
  const { event_id, ...rest } = JSON.parse(init.body); assert.match(event_id, /^[a-f0-9-]{36}$/);
  assert.deepEqual(rest, { event_type: 'editor_opened', app_version: manifest.version, edition: 'pro', properties: { title_hash: createHash('sha256').update('私人手稿').digest('hex') } });
  await editorTelemetry('oss', options).opened('  ');
  assert.deepEqual(JSON.parse(events[1].init.body).properties, {}); assert.equal(JSON.parse(events[1].init.body).edition, 'oss');
  assert.notEqual(event_id, JSON.parse(events[1].init.body).event_id);
  process.env.WESTUDIO_TELEMETRY = '0';
  for (const edition of ['pro', 'oss']) await editorTelemetry(edition, options).opened('x');
  assert.equal(events.length, 2);
});
