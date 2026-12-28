import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { createEditorServer } from '../modules/editor/tools/server.mjs';
import { continueEditing } from './promotion.mjs';

const project = await fs.mkdtemp(path.join(os.tmpdir(), 'westudio-promotion-'));
const evidence = process.env.PROMO_EVIDENCE_DIR;
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
let runtime, browser;
try {
  const samples = 'assets/readme/samples';
  const markdown = await fs.readFile(path.join(samples, 'essay.md'), 'utf8');
  runtime = await createEditorServer({ project, port: 0, markdown, assetDirs: [samples] });
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || await fs.access(chrome).then(() => chrome, () => undefined) });
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(runtime.url + '/')) errors.push(request.url());
  });
  const dialog = page.getByRole('dialog', { name: '升级到 WeStudio Pro', exact: true });
  const close = dialog.getByRole('button', { name: '关闭升级介绍' });
  const buy = dialog.getByRole('link', { name: '前往官网购买 Pro' });
  const viewport = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await document.fonts.ready;
      await Promise.all([...document.images].map(img => img.decode()));
    });
  };
  const capture = async name => {
    if (evidence) await page.screenshot({ animations: 'disabled', path: path.join(evidence, name + '.png') });
  };
  for (const design of ['offer', 'showcase', 'compare']) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${runtime.url}/?promo=${design}#token=${runtime.token}`);
    await dialog.waitFor();
    assert.ok(await dialog.evaluate((el, name) => el.classList.contains('pro-' + name) && el.matches(':modal'), design));
    assert.equal(await buy.getAttribute('href'), 'https://westudio.airyanchen.cc/account');
    assert.equal(await buy.getAttribute('rel'), 'noopener noreferrer');
    for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [390, 844], [375, 667], [320, 568]]) {
      await viewport(width, height);
      await capture(`${design}-${width}`);
      const bounds = await dialog.evaluate(el => {
        const box = el.getBoundingClientRect(), surface = el.querySelector('.pro-surface');
        return { fits: box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth,
          overflow: surface.scrollWidth - surface.clientWidth, scroll: surface.scrollHeight - surface.clientHeight };
      });
      assert.ok(bounds.fits && bounds.overflow <= 1, `${design} at ${width}`);
      assert.ok(bounds.scroll <= 1, `${design} actions should fit at ${width}×${height}`);
    }
    if (design === 'showcase') {
      await viewport(1440, 900);
      for (const label of ['行业周报', '艺术指南']) {
        const previous = await dialog.locator('img').first().getAttribute('src');
        await dialog.getByRole('button', { name: label }).click();
        await dialog.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
        assert.notEqual(await dialog.locator('img').first().getAttribute('src'), previous);
        await capture(label);
      }
    }
    await close.click();
    await dialog.waitFor({ state: 'hidden' });
    if (design === 'offer' && evidence) {
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        await viewport(width, height);
        await capture('background-' + width);
      }
    }
    await page.reload();
    await continueEditing(page);
    assert.equal(runtime.store.current.revision, 0);
  }
  assert.deepEqual(errors, []);
  console.log('PASS Pro dialogs: three designs, responsive layouts, sample switching, dismissal and reload');
} finally {
  await browser?.close();
  await runtime?.close();
  await fs.rm(project, { recursive: true, force: true });
}
