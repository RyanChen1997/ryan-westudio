// Development-only simulation on real export HTML; not a WeChat client test.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { ProjectStore } from '../modules/editor/core/store.mjs';
import { exportArticle } from '../modules/editor/export/index.mjs';
import darkMode from '../modules/editor/render/mp-darkmode.cjs';

const title = '在窄屏中自然换行且不被章号装饰遮挡的完整标题';
const long = '这是一个会在窄屏多次折行的段落，用来检查卡片中的文字是否完整可读。'.repeat(3);
const markdown = [`# 主章甲${title}`, `:::card\n提示首段${long}\n\n提示次段${long}\n:::`,
  ...[2, 3, 4, 5].map(i => `# 主章${i}${title}`)].join('\n\n');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'westudio-paste-layout-'));
const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.CHROME_PATH || await fs.access(systemChrome).then(() => systemChrome, () => undefined);
const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage();
  for (const id of ['pine-orange-poster', 'blue-swatches']) {
    const store = new ProjectStore(path.join(root, id));
    const sample = id === 'blue-swatches' ? `${markdown}\n\n# 同一段河堤，走起来像两个季节\n\n# 走一段明天还想走的路\n\n# 短章\n` : markdown;
    const snapshot = await store.open({ markdown: sample, sourceMarkdown: sample, templateId: id });
    const { html } = await exportArticle(snapshot, store);
    for (const width of (id === 'blue-swatches' ? [320, 390, 1280] : [320, 390])) {
      await page.setViewportSize({ width, height: 900 });
      await page.setContent('<!doctype html><body style="margin:0">' + html);
      await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
      if (id === 'blue-swatches') {
        const paper = () => page.locator('body > section').evaluate(el => {
          const brush = getComputedStyle(el.firstElementChild), swatches = getComputedStyle(el.firstElementChild.firstElementChild);
          return { colors: [getComputedStyle(el).backgroundColor, brush.backgroundColor], repeat: [brush.backgroundRepeat, swatches.backgroundRepeat],
            layers: [brush.backgroundImage, swatches.backgroundImage] };
        });
        const headings = page.locator('[aria-level="1"]');
        const geometry = () => headings.evaluateAll(els => els.map(el => {
          const frame = el.getBoundingClientRect(), h = el.querySelector('h1'), text = h.getBoundingClientRect();
          const camera = el.querySelector('img').getBoundingClientRect();
          return { offset: Math.round(text.left + text.width / 2 - frame.left - frame.width / 2), align: getComputedStyle(h).textAlign,
            camera: Math.round(camera.width), gap: Math.floor(camera.left - text.right),
            lines: Math.round(h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight)), frame: Math.round(frame.width) };
        }));
        await page.evaluate(() => { document.body.style.cssText = 'width:calc(100% - 40px);max-width:677px;margin:0 auto'; document.documentElement.style.setProperty('--weui-BG-1', '#f7f7f7'); });
        const original = await paper(), before = await geometry();
        assert.equal(before.length, 8);
        assert.ok(before.every(h => h.offset === 0 && h.align === 'center' && h.camera === 48 && h.gap >= 0));
        await headings.evaluateAll(els => els.forEach(el => {
          // The WeChat desktop page overrides the frame as well as the H1.
          el.style.setProperty('max-width', '100%', 'important');
          el.querySelector('h1').style.setProperty('max-width', '100%', 'important');
          const img = el.querySelector('img'), wrap = document.createElement('span');
          img.before(wrap); wrap.append(img);
          img.style.setProperty('width', '52px', 'important'); img.style.setProperty('max-width', '100%', 'important');
        }));
        const rewritten = await geometry();
        assert.deepEqual(rewritten, before, 'WeChat title width override and image wrapper do not change centering, wrapping or camera size');
        assert.deepEqual(rewritten.slice(-3).map(h => h.lines), width === 320 ? before.slice(-3).map(h => h.lines) : [2, 2, 1]);
        assert.ok(rewritten.slice(-3, -1).every(h => h.lines >= 2 && h.frame <= 424));
        console.log(`blue-swatches ${width}px: article headings ${rewritten.slice(-3, -1).map(h => h.lines).join('/')} lines, camera ${rewritten[0].camera}px`);
        assert.deepEqual(original.colors, ['rgb(155, 199, 237)', 'rgb(155, 199, 237)']);
        assert.deepEqual(original.repeat, ['repeat', 'no-repeat']);
        assert.ok(original.layers.every(layer => layer.startsWith('url(') && layer.match(/url\(/g).length === 1));
        assert.notEqual(original.layers[0], original.layers[1]);
        await page.setContent('<body style="margin:0">' + darkMode.simulateDark(html));
        const night = await paper();
        assert.equal(night.colors[0], night.colors[1]);
        assert.deepEqual(night.layers, original.layers, 'night simulation preserves each PNG byte-for-byte');
        continue;
      }
      const paragraphs = page.locator('[aria-level="1"] p');
      const metrics = () => paragraphs.evaluateAll(els => els.map(el => {
        const range = document.createRange(); range.selectNodeContents(el);
        return [Math.round(el.getBoundingClientRect().width), range.getClientRects().length];
      }));
      const before = await metrics();
      assert.equal(before.length, 5);
      assert.ok(before.every(([w, lines]) => w >= width / 2 && lines > 1));
      await page.evaluate(() => document.querySelectorAll('[style]').forEach(el => el.style.removeProperty('position')));
      assert.deepEqual(await metrics(), before, `${id} ${width}px after removing position`);
      await page.evaluate(() => {
        for (const image of document.querySelectorAll('img[aria-hidden="true"]')) {
          const wrap = document.createElement('span'); wrap.style.verticalAlign = 'middle';
          image.before(wrap); wrap.append(image);
          image.style.setProperty('width', `${image.naturalWidth}px`, 'important');
          image.style.setProperty('height', 'auto', 'important');
          image.style.setProperty('max-width', '100%', 'important');
        }
      });
      assert.deepEqual(await metrics(), before, `${id} ${width}px after wrapping and resizing ornaments`);
      console.log(`${id} ${width}px: ${before[0][0]}px, ${before[0][1]} lines before and after`);
    }
  }
  console.log('PASS paste layout (2 presets at 320px and 390px; blue-swatches also at 1280px)');
} finally {
  await browser.close(); await fs.rm(root, { recursive: true, force: true });
}
