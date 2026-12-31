import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { templates } from '../modules/templates/registry.mjs';
import manifest from '../package.json' with { type: 'json' };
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
  const prompt = '帮我把 skill `ryan-westudio` 升级到 pro';
  const preview = dialog.getByText(prompt, { exact: true });
  const copy = dialog.getByRole('button', { name: '复制提示词', exact: true });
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
  const dock = page.getByRole('button', { name: '升级到 WeStudio Pro', exact: true });
  // Check the painted bar itself. The modal already hides background roles from assistive technology.
  const dockButton = page.locator('.pro-dock-button');
  const draft = page.getByRole('button', { name: '推送到草稿箱', exact: true });
  const table = dialog.getByRole('table', { name: '开源版与 Pro 版功能对比' });
  await page.goto(`${runtime.url}/#token=${runtime.token}`);
  await table.waitFor();
  assert.equal(await dockButton.isVisible(), false);
  assert.ok(await dialog.evaluate(el => el.matches(':modal')));
  assert.equal(await buy.getAttribute('href'), 'https://westudio.airyanchen.cc/account');
  assert.equal(await buy.getAttribute('rel'), 'noopener noreferrer');
  await copy.waitFor();
  await dialog.getByText('一句话让 AI 帮你升级 pro', { exact: true }).waitFor();
  assert.equal(await preview.getAttribute('title'), prompt);
  for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [460, 800], [390, 844], [375, 667], [320, 568]]) {
    await viewport(width, height);
    assert.deepEqual(await table.locator('tbody tr').first().locator('td').allTextContents(),
      [`${templates.length} 套`, `${manifest.proTemplateCount} 套`]);
    await capture('comparison-' + width);
    const clipped = await preview.evaluate(el => el.scrollWidth > el.clientWidth);
    if (width >= 768) assert.equal(clipped, false);
    if (width === 320) assert.equal(clipped, true);
    if (clipped) assert.equal(await preview.evaluate(el => getComputedStyle(el).textOverflow), 'ellipsis');
    const bounds = await dialog.evaluate(el => {
      const box = el.getBoundingClientRect(), surface = el.querySelector('.pro-surface');
      return { fits: box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth,
        overflow: surface.scrollWidth - surface.clientWidth, scroll: surface.scrollHeight - surface.clientHeight };
    });
    assert.ok(bounds.fits && bounds.overflow <= 1 && bounds.scroll <= 1, `dialog should fit at ${width}×${height}`);
  }
  // Keep the user's clipboard intact while checking both entry points and denied permission.
  await page.evaluate(() => {
    window.copies = [];
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async text => {
        if (window.denyCopy) throw new DOMException('Denied', 'NotAllowedError');
        window.copies.push(text);
      },
    } });
  });
  await preview.click();
  assert.deepEqual(await page.evaluate(() => window.copies), [prompt]);
  await dialog.getByRole('button', { name: '已复制', exact: true }).waitFor({ timeout: 2000 });
  await capture('copied-320');
  await page.evaluate(() => { window.denyCopy = true; });
  await dialog.getByRole('button', { name: '已复制', exact: true }).click();
  await dialog.getByText(/请手动复制/).waitFor();
  assert.equal(await page.evaluate(() => getSelection().toString()), prompt);
  assert.equal(await preview.evaluate(el => el.scrollWidth > el.clientWidth), false);
  await viewport(1440, 900);
  await page.evaluate(() => { window.denyCopy = false; });
  await copy.press('Enter');
  await dialog.getByRole('button', { name: '已复制', exact: true }).waitFor();
  assert.deepEqual(await page.evaluate(() => window.copies), [prompt, prompt]);
  assert.equal(page.context().pages().length, 1);
  assert.equal(runtime.store.current.revision, 0);
  await capture('copied-1440');
  // No intermediate shrinking state when the OS requests reduced motion.
  await close.click();
  assert.equal(await page.locator('[data-minimizing]').count(), 0);
  await dialog.waitFor({ state: 'hidden' });
  await dock.waitFor();
  await dock.click();
  await copy.waitFor();
  await continueEditing(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await viewport(width, height);
    await page.reload();
    await table.waitFor();
    for (const [index, entry] of [dock, draft, dock].entries()) {
      assert.equal(await dockButton.isVisible(), false, 'the open dialog replaces the bar');
      await close.click();
      assert.equal(await dockButton.isVisible(), false, 'the bar stays hidden while the dialog shrinks');
      // Sample the actual motion just before the modal closes.
      const landing = await dialog.evaluate(el => {
        const animation = el.getAnimations().find(a => a.effect.getKeyframes().some(k => k.clipPath));
        if (!animation) throw new Error('Expected the dialog to shrink toward the dock');
        animation.pause();
        animation.currentTime = animation.effect.getTiming().duration - 1;
        const rect = el.getBoundingClientRect();
        const result = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width };
        animation.play();
        return result;
      });
      await dialog.waitFor({ state: 'hidden' });
      await dock.waitFor();
      const bar = await dock.boundingBox();
      const pill = await page.locator('.pro-dock').boundingBox();
      assert.ok(pill.width <= 200 && pill.height <= 32, 'keep the upgrade tab compact');
      if (width === 390) assert.ok(bar.height >= 44, 'keep the tap target large enough on phones');
      assert.ok(bar.y > height * .8 && bar.y + bar.height <= height, 'dock stays near the bottom');
      assert.ok(Math.abs(landing.x - bar.x - bar.width / 2) < 2 && Math.abs(landing.y - bar.y - bar.height / 2) < 2
        && Math.abs(landing.width - bar.width) < 2, JSON.stringify({ landing, bar }));
      const editor = await page.locator(width === 390 ? '.studio' : '.editor-stage').boundingBox();
      assert.ok(editor.y + editor.height <= bar.y, 'the dock must not cover the editor');
      assert.ok(height - editor.y - editor.height <= 48, 'reserve only a narrow strip below the editor');
      if (!index) await capture('dock-' + width);
      await entry.click();
      await table.waitFor();
    }
    await continueEditing(page);
    await dock.waitFor();
    assert.equal(runtime.store.current.revision, 0);
  }
  assert.deepEqual(errors, []);
  console.log('PASS Pro comparison: prompt copy and fallback, responsive layouts, minimize to dock, reopen, reduced motion and reload');
} finally {
  await browser?.close();
  await runtime?.close();
  await fs.rm(project, { recursive: true, force: true });
}
