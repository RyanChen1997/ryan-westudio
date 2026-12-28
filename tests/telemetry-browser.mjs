import { continueEditing } from './promotion.mjs';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import manifest from '../package.json' with { type: 'json' };
import { createEditorServer } from '../modules/editor/tools/server.mjs';
import { editorTelemetry } from '../modules/editor/tools/telemetry.mjs';

const root = await mkdtemp(path.join(os.tmpdir(), 'editor-open-browser-')), project = path.join(root, 'project');
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(macChrome) ? macChrome : undefined) });
let runtime;
try {
  delete process.env.WESTUDIO_TELEMETRY; // All external event sends use the offline stub below.
  const events = [], options = { fetcher: async (_url, init) => { events.push(JSON.parse(init.body)); throw Error('offline'); } };
  const start = () => createEditorServer({ project, port: 0, telemetry: editorTelemetry(manifest.name === 'ryan-westudio-pro' ? 'pro' : 'oss', options), markdown: '---\ntitle: 试稿\n---\n\n正文' });
  const context = await browser.newContext(), page = await context.newPage();
  const ready = () => page.waitForResponse(r => r.url().endsWith('/api/telemetry/opened') && r.status() === 204);
  const open = async () => {
    runtime = await start(); await Promise.all([ready(), page.goto(`${runtime.url}/#token=${runtime.guiToken ?? runtime.token}`)]);
    await page.locator('.tiptap').waitFor();
    await continueEditing(page);
    assert.equal(await page.getByText('使用统计与隐私', { exact: true }).count(), 0);
  };
  await open(); assert.equal(events.length, 1);
  await Promise.all([ready(), page.reload()]); await continueEditing(page); assert.equal(events.length, 1);
  const blocked = await context.newPage();
  const denied = new Promise(resolve => blocked.on('websocket', ws => ws.on('framereceived', frame => {
    if (JSON.parse(frame.payload).method === 'blocked') resolve();
  })));
  await blocked.goto(runtime.url); await denied; assert.equal(await blocked.locator('.tiptap').count(), 0);
  assert.equal(await blocked.getByRole('dialog').count(), 0);
  assert.equal(events.length, 1); await blocked.close();
  await page.goto('about:blank'); await runtime.close(); runtime = null;
  process.env.WESTUDIO_TELEMETRY = '0'; await open(); assert.equal(events.length, 1);
  await page.goto('about:blank'); await runtime.close(); runtime = null;
  delete process.env.WESTUDIO_TELEMETRY;
  await open(); assert.equal(events.length, 2); assert.notEqual(events[0].event_id, events[1].event_id);
  await page.locator('.tiptap p').first().click(); await page.keyboard.type('ok'); await page.getByText(/已保存 · Markdown 已同步 · r[1-9]/).waitFor();
  assert.match(runtime.store.current.markdown, /ok/);
  console.log('PASS editor telemetry: active mount, refresh, blocked tab, env opt-out, no settings UI, restart, offline editing');
} finally { await browser.close(); await runtime?.close(); await rm(root, { recursive: true, force: true }); }
