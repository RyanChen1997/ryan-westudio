import { continueEditing } from './promotion.mjs';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { createEditorServer } from '../modules/editor/tools/server.mjs';

const project = await fs.mkdtemp(path.join(os.tmpdir(), 'westudio-swipe-'));
const runtime = await createEditorServer({ project, port: 0, markdown: '# 午后的河堤\n\n冬日散步。', templateId: 'apricot-notes' });
let browser;
try {
  const chrome = process.env.CHROME_PATH || await fs.stat('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    .then(() => '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', () => undefined);
  browser = await chromium.launch({ headless: true, executablePath: chrome });
  const errors = [];
  async function open(options) {
    const p = await browser.newPage({ ...options, reducedMotion: 'reduce' });
    p.setDefaultTimeout(6000);
    p.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await p.route('**/api/clipboard/images', r => r.fulfill({ status:503 }));
    await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: {
      write: async items => { window.copied = await (await items[0].getType('text/html')).text(); }
    }}));
    await p.goto(runtime.url + '/#token=' + runtime.token); await p.locator('.tiptap').waitFor();
    await continueEditing(p); return p;
  }
  async function api(method, body) {
    const r = await fetch(runtime.url + '/api/tools/' + method, {
      method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + runtime.token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, 200, await r.clone().text()); return r.json();
  }
  const snapshot = () => api('snapshot');
  const page = await open({ viewport: { width: 1440, height: 980 } });
  const btn = name => page.getByRole('button', { name, exact: true });
  const item = name => page.getByRole('menuitem', { name, exact: true });
  const group = page.locator('[data-swipe-gallery]');
  const track = group.locator('[aria-label="左右滑动查看照片"]');
  const count = n => group.getByText(n, { exact:true }).waitFor();
  const pick = async (button, files, multiple = true) => {
    const chooser = page.waitForEvent('filechooser');
    await button.click();
    const form = await chooser;
    assert.equal(form.isMultiple(), multiple);
    await form.setFiles(files);
  };
  const openPicker = async () => {
    await page.locator('.tiptap').getByText('冬日散步。', { exact:true }).hover();
    await btn('区块操作菜单').click(); await item('在下方插入块').click();
    await item('图片').hover(); await item('多图 · 左右滑动').waitFor();
  };
  const riverside = await sharp({create:{width:720,height:480,channels:3,background:'#296b69'}}).png().toBuffer();
  const small = await fs.readFile('fixtures/article-sample.png');
  const files = Array.from({ length: 7 }, (_, i) => ({ name:'冬日' + i + '.png', mimeType:'image/png', buffer:i === 0 ? riverside : small }));
  const names = () => track.locator('img').evaluateAll(imgs => imgs.map(i=>i.alt));
  await openPicker();
  await page.screenshot({path:path.join(project,'picker.png')});
  let desktopDialogs = 0;
  page.on('filechooser', () => { desktopDialogs++; });
  await item('多图 · 左右滑动').click();
  await count('1 / 2');
  assert.equal(desktopDialogs, 0, 'inserting the layout must not open a file chooser');
  const pictures = track.locator('img');
  const sources = () => pictures.evaluateAll(nodes => nodes.map(n => n.getAttribute('src')));
  const blank = await pictures.first().getAttribute('src');
  assert.deepEqual(await sources(), [blank, blank]);
  const [asset] = Object.values((await snapshot()).assets);
  assert.equal(blank, '/assets/' + asset.id);
  // Compare decoded pixels because project import re-encodes the shared PNG.
  const pixels = source => sharp(source).ensureAlpha().raw().toBuffer();
  assert.deepEqual(await pixels(path.join(project,asset.path)), await pixels('modules/editor/gui/assets/photo-placeholder.png'));
  await group.scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(project,'placeholders.png')});
  const cancel = await snapshot();
  await pictures.first().hover(); await page.locator('.photo-replace-mask').getByText('更换图片').waitFor();
  await pick(pictures.first(), [], false);
  await pick(btn('添加照片'), []);
  assert.equal((await snapshot()).revision, cancel.revision);
  await pick(btn('添加照片'), files.slice(2,5)); await count('3 / 5');
  assert.deepEqual((await sources()).slice(0,2), [blank,blank]);
  await track.focus(); await page.keyboard.press('Home'); await count('1 / 5');
  await pick(pictures.first(), [files[0]], false);
  await track.locator('img[alt="冬日0.png"]').waitFor();
  assert.equal((await sources())[1], blank);
  await api('save', { expectedRevision:(await snapshot()).revision });
  await page.reload(); await continueEditing(page); await count('1 / 5');
  assert.equal((await sources())[1], blank);
  await btn('下一张').click(); await count('2 / 5');
  await pick(pictures.nth(1), [files[1]], false);
  await track.locator('img[alt="冬日1.png"]').waitFor();
  await btn('上一张').click(); await count('1 / 5');
  assert.deepEqual(await names(), files.slice(0,5).map(f=>f.name));
  await group.scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(project,'desktop.png')});
  const first = await snapshot();
  await btn('下一张').click(); await count('2 / 5');
  await btn('上一张').click(); await count('1 / 5');
  const box = await track.boundingBox();
  const beforeDrag = desktopDialogs;
  await page.mouse.move(box.x + box.width * .8, box.y + 100); await page.mouse.down();
  await page.mouse.move(box.x + box.width * .25, box.y + 100, { steps:8 }); await page.mouse.up();
  await count('2 / 5');
  assert.equal(desktopDialogs, beforeDrag, 'dragging must not open the picker');
  await track.focus(); await page.keyboard.press('ArrowRight'); await count('3 / 5');
  assert.equal((await snapshot()).revision, first.revision);
  await pick(btn('添加照片'), files.slice(5)); await count('6 / 7');
  assert.deepEqual(await names(), files.map(f=>f.name));
  await btn('向前移动照片').click(); await count('5 / 7');
  assert.equal((await names())[4], files[5].name);
  await btn('移除当前照片').click(); await track.locator('img').nth(6).waitFor({state:'detached'});
  assert.equal((await names()).length, 6);
  await btn('撤销').click(); await track.locator('img').nth(6).waitFor();
  await track.focus(); await page.keyboard.press('End'); await count('7 / 7');
  await pick(btn('更换当前照片'), [files[0]], false);
  await page.waitForFunction(()=>document.querySelector('[data-swipe-gallery] [data-article-node="image"]:last-child img').src === document.querySelector('[data-swipe-gallery] img').src);
  const saved = await snapshot();
  await api('save', {expectedRevision:saved.revision}); await page.reload(); await continueEditing(page); await count('1 / 7');
  assert.deepEqual((await snapshot()).doc, saved.doc);
  await api('operations',{expectedRevision:saved.revision,operations:[{type:'template',templateId:'beijing-art-calendar'}]});
  await count('1 / 7'); assert.equal((await names()).length, 7);
  await btn('复制到公众号').click(); await page.waitForFunction(()=>window.copied);
  const html = await page.evaluate(()=>window.copied);
  assert.doesNotMatch(html,/data-block-ui|data-swipe-gallery|添加照片|更换当前照片|<button|<script/);
  const output = await browser.newPage({viewport:{width:375,height:800}});
  await output.setContent(html);
  const strip = output.locator('[aria-label="左右滑动查看照片"]');
  assert.equal(await strip.locator('img').count(),7);
  assert.ok(await strip.evaluate(el=>{el.scrollLeft=el.scrollWidth;return el.scrollLeft>el.clientWidth && document.documentElement.scrollWidth<=innerWidth;}));
  await output.close(); await page.close();
  const mobile = await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const mobileTrack = mobile.locator('[data-swipe-gallery] [aria-label="左右滑动查看照片"]');
  await mobileTrack.scrollIntoViewIfNeeded();
  await mobile.screenshot({path:path.join(project,'mobile.png')});
  const rect = await mobileTrack.boundingBox();
  const cdp = await mobile.context().newCDPSession(mobile);
  const point = f => [{x:rect.x+rect.width*f,y:rect.y+rect.height/2}];
  let dialogs=0; mobile.on('filechooser',()=>dialogs++);
  const previous = await snapshot();
  // A page counter can change halfway through a touch fling. Wait for its snap
  // to finish before navigating back to the first slide and tapping the photo.
  await mobileTrack.evaluate(el => {
    el.addEventListener('scrollend', () => { window.swipeSettled = true; }, { once:true });
  });
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(.85)});
  for(const f of [.7,.5,.32,.18]) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(f)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await mobile.waitForFunction(()=>window.swipeSettled && document.querySelector('[data-swipe-gallery] output').textContent !== '1 / 7');
  assert.equal((await snapshot()).revision, previous.revision);
  assert.equal(dialogs,0); await cdp.detach();
  await mobileTrack.evaluate(el => el.scrollTo({left:0, behavior:'instant'}));
  await mobile.getByText('1 / 7',{exact:true}).waitFor();
  const mobilePicker = mobile.waitForEvent('filechooser');
  await mobileTrack.locator('img').first().tap();
  const change = await mobilePicker;
  assert.equal(change.isMultiple(),false); await change.setFiles([files[1]]);
  await mobile.waitForFunction(()=>document.querySelector('[data-swipe-gallery] img').src === document.querySelector('[data-swipe-gallery] [data-article-node="image"]:nth-child(2) img').src);
  assert.deepEqual(errors,[]);
  console.log('PASS swipe gallery shared placeholders, append, reorder, undo, direct replacement, reload, template, clipboard, mouse and touch');
} finally {
  console.log('Gallery evidence',project);
  await browser?.close(); await runtime.close();
}
