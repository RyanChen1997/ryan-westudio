import { continueEditing } from './promotion.mjs';
import { choosePhoto } from './photo-picker.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { createEditorServer } from '../modules/editor/tools/server.mjs';

const project = await fs.mkdtemp(path.join(os.tmpdir(), 'wechat-block-browser-'));
const evidence = await fs.mkdtemp(path.join(os.tmpdir(), 'wechat-block-ui-evidence-'));
let runtime, browser;
try {
  runtime = await createEditorServer({ project, port: 0, templateId: 'blue-sequence', markdown: await fs.readFile('fixtures/editor-smoke.md', 'utf8') });
  const executablePath = process.env.CHROME_PATH || await fs.stat('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome').then(() => '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', () => undefined);
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], viewport: { width: 1440, height: 960 } });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const headers = { Authorization: `Bearer ${runtime.token}`, 'Content-Type': 'application/json' };
  const snapshot = async () => {
    const response = await fetch(`${runtime.url}/api/tools/snapshot`, { headers });
    assert.equal(response.status, 200); return response.json();
  };
  const op = async (...operations) => {
    const current = await snapshot();
    const response = await fetch(`${runtime.url}/api/tools/operations`, { method: 'POST', headers, body: JSON.stringify({ expectedRevision: current.revision, operations }) });
    assert.equal(response.status, 200, await response.clone().text()); return response.json();
  };
  const button = name => page.getByRole('button', { name, exact: true });
  const item = name => page.getByRole('menuitem', { name, exact: true });
  const block = id => page.locator(`.tiptap [data-node-id="${id}"]`);
  const openMenu = async (id, padding = false) => {
    await page.mouse.move(5, 5);
    await block(id).hover(padding ? { position: { x: 4, y: 4 } } : {});
    await page.waitForFunction(id => document.querySelector('.block-handle')?.dataset.blockId === id, id);
    const rect = await button('区块操作菜单').boundingBox();
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2, { steps: 12 });
    assert.equal(await button('区块操作菜单').getAttribute('data-block-id'), id, 'text-to-handle corridor must retain target');
    await button('区块操作菜单').click();
    await page.getByRole('menu', { name: '块操作', exact: true }).waitFor();
  };
  const insert = async (anchor, where = 'after') => {
    await openMenu(anchor);
    const before = await snapshot(), ids = new Set(before.nodes.map(node => node.id));
    await item(where === 'after' ? '在下方插入块' : '在上方插入块').click();
    await page.getByRole('menu', { name: '新增区块样式', exact: true }).waitFor();
    const after = await snapshot(), added = after.nodes.find(node => node.type === 'paragraph' && !ids.has(node.id));
    assert.ok(added); assert.equal(added.text, '');
    assert.deepEqual(await page.getByRole('menu', { name: '新增区块样式', exact: true }).getByRole('menuitem').allTextContents(), ['普通段落', '引用块', '提示块', '图片', '装饰条', '其他样式']);
    assert.equal(await item('普通段落').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(244, 240, 255)');
    return { id: added.id, before, after };
  };
  const waitEditorFocus = () => page.waitForFunction(() => document.activeElement?.classList.contains('tiptap'));
  const headingTop = async id => block(id).evaluate(el => el.getBoundingClientRect().top);

  await page.goto(`${runtime.url}/#token=${runtime.token}`); await page.locator('.tiptap').waitFor();
  await continueEditing(page);
  const initial = await snapshot(), paragraph = initial.nodes.find(node => node.type === 'paragraph');
  await openMenu(paragraph.id);
  assert.deepEqual(await page.getByRole('menu', { name: '块操作', exact: true }).getByRole('menuitem').allTextContents(), ['删除此块', '在上方插入块', '在下方插入块']);
  assert.equal((await snapshot()).revision, initial.revision);
  await page.screenshot({ path: path.join(evidence, 'block-actions.png') });
  await page.keyboard.press('Escape');
  assert.equal((await snapshot()).revision, initial.revision);

  // A default empty paragraph is inserted immediately; dismissing the picker keeps it.
  // Exercise the shared fit-content rule without bundling a Pro template.
  const widths = await page.evaluate(() => {
    const probe = document.createElement('section');
    probe.className = 'editor-body';
    probe.innerHTML = '<div class="tiptap" contenteditable="true"><p data-article-node="paragraph" style="width:fit-content;max-width:90%;margin:auto"><br class="ProseMirror-trailingBreak"></p></div>';
    document.body.append(probe);
    const line = probe.querySelector('p'), blank = line.getBoundingClientRect().width;
    line.textContent = '正文';
    const filled = line.getBoundingClientRect().width;
    probe.remove();
    return {blank, filled};
  });
  assert.ok(widths.blank > widths.filled && widths.filled > 0, 'empty paragraphs keep a usable target until typing');
  const cancelled = await insert(paragraph.id);
  assert.equal(cancelled.after.markdown, cancelled.before.markdown);
  await page.screenshot({ path: path.join(evidence, 'basic-style-picker.png') });
  await page.keyboard.press('Escape'); await waitEditorFocus();
  assert.ok((await snapshot()).nodes.some(node => node.id === cancelled.id));
  await button('撤销').click(); assert.deepEqual((await snapshot()).doc, initial.doc);
  const outside = await insert(paragraph.id);
  await page.getByRole('tab', { name: '模板选择', exact: true }).click();
  await page.getByRole('menu', { name: '新增区块样式', exact: true }).waitFor({ state: 'hidden' });
  assert.ok((await snapshot()).nodes.some(node => node.id === outside.id));
  assert.equal((await snapshot()).revision, outside.after.revision);
  await button('撤销').click();

  // Above the very first heading, ordinary paragraph finishes without a second block.
  const firstHeading = initial.nodes.find(node => node.type === 'heading');
  const above = await insert(firstHeading.id, 'before');
  assert.equal(above.after.doc.content[0].attrs.id, above.id);
  assert.equal(above.after.doc.content[1].attrs.id, firstHeading.id);
  await item('普通段落').click(); await waitEditorFocus();
  await page.keyboard.insertText('新增普通');
  await page.keyboard.insertText('段落。');
  assert.equal((await snapshot()).nodes.find(node => node.id === above.id).text, '新增普通段落。');
  await openMenu(above.id); await item('删除此块').click();
  assert.equal((await snapshot()).nodes.some(node => node.id === above.id), false);
  await button('撤销').click(); assert.equal((await snapshot()).nodes.find(node => node.id === above.id).text, '新增普通段落。');
  await button('重做').click();

  const quote = await insert(paragraph.id);
  await item('引用块').click(); await waitEditorFocus(); await page.keyboard.insertText('新增引用块。');
  let current = await snapshot();
  assert.equal(current.nodes.find(node => node.id === quote.id).type, 'blockquote');
  assert.equal(current.doc.content.length, quote.after.doc.content.length, 'style conversion must not insert another sibling');
  assert.match(current.markdown, /> 新增引用块/);

  const callout = await insert(paragraph.id, 'before');
  await item('提示块').click(); await waitEditorFocus(); await page.keyboard.insertText('新增提示块。');
  current = await snapshot(); assert.equal(current.nodes.find(node => node.id === callout.id).type, 'card');
  assert.match(current.markdown, /:::card\n新增提示块/);
  const inner = current.nodes.find(node => node.type === 'paragraph' && node.text === '新增提示块。');
  await openMenu(inner.id); await page.keyboard.press('Escape'); // Nested text must not switch to its parent en route to the handle.

  const divider = await insert(paragraph.id); await item('装饰条').click();
  assert.equal((await snapshot()).nodes.find(node => node.id === divider.id).type, 'horizontalRule');

  const picture = path.join(project, 'local-image.png');
  await sharp({ create: { width: 32, height: 24, channels: 3, background: '#4477aa' } }).png().toFile(picture);
  const image = await insert(paragraph.id);
  await item('图片').hover();
  let dialogs = 0; page.on('filechooser', () => { dialogs++; });
  await item('单图 · 原幅').click();
  await block(image.id).locator('xpath=self::img').waitFor();
  assert.equal(dialogs, 0, 'choosing a layout must not open a file dialog');
  const blank = await block(image.id).getAttribute('src');
  await choosePhoto(page, block(image.id), []);
  assert.equal(await block(image.id).getAttribute('src'), blank, 'cancel keeps the placeholder');
  await choosePhoto(page, block(image.id), picture);
  await page.waitForFunction(id => document.querySelector(`[data-node-id="${id}"]`)?.alt === 'local-image.png', image.id);
  current = await snapshot(); assert.equal(current.nodes.find(node => node.id === image.id).type, 'image');
  assert.equal(current.doc.content.length, image.after.doc.content.length);

  await op({ type: 'select', nodeId: image.id, node: true }); await page.locator('.tiptap').focus();
  const keyboardFile = page.waitForEvent('filechooser'); await page.keyboard.press('Enter'); await (await keyboardFile).setFiles([]);
  assert.deepEqual((await snapshot()).doc, current.doc, 'cancel after replacement keeps the photo');

  // The scrim must not consume the editor's native image drag.
  const beforeMove = await op(...['落点', '中间行'].map(text => ({ type: 'insertBlock', block: 'paragraph', text, afterId: image.id })), { type: 'resizeImage', nodeId: image.id, scale: 20 });
  const beforeDragDialogs = dialogs;
  await block(image.id).hover(); await page.locator('.photo-replace-mask').waitFor();
  await block(image.id).dragTo(block(beforeMove.nodes.find(n => n.text === '落点').id), { targetPosition: { x: 90, y: 12 } });
  const moved = await snapshot();
  assert.notDeepEqual(moved.doc, beforeMove.doc);
  assert.ok(moved.nodes.find(n => n.id === image.id).position > moved.nodes.find(n => n.text === '中间行').position);
  assert.equal(dialogs, beforeDragDialogs);
  await button('撤销').click(); assert.deepEqual((await snapshot()).doc, beforeMove.doc);
  await button('撤销').click(); current = await snapshot();

  // One drag = one visually identical edit/export transaction, with untouched Markdown and PNG.
  const beforeResize = current;
  const imageBox = () => block(image.id).boundingBox();
  const resized = () => page.getByRole('slider', { name: '调整图片大小', exact: true });
  const original = await imageBox();
  await openMenu(image.id);
  assert.deepEqual(await page.getByRole('menu', { name: '块操作', exact: true }).getByRole('menuitem').allTextContents(),
    ['删除此块', '在上方插入块', '在下方插入块', '调整图片大小']);
  await item('调整图片大小').click();
  assert.equal(await resized().getAttribute('aria-valuemin'), '10');
  assert.equal(await resized().getAttribute('aria-valuemax'), '100');
  assert.equal(await resized().getAttribute('aria-valuetext'), '100%');
  await page.screenshot({ path: path.join(evidence, 'image-scale-slider.png') });
  const thumb = await resized().boundingBox();
  const track = await page.locator('.astryx-slider-track').boundingBox();
  const thumbX = thumb.x + thumb.width / 2, thumbY = thumb.y + thumb.height / 2;
  await page.mouse.move(thumbX, thumbY); await page.mouse.down();
  await page.mouse.move(track.x - 20, thumbY, { steps: 10 });
  assert.equal((await snapshot()).revision, beforeResize.revision, 'partial drags do not write');
  await page.mouse.up();
  current = await snapshot();
  assert.equal(current.nodes.find(n => n.id === image.id).attrs.scale, 10, `drag stopped at ${await resized().getAttribute('aria-valuetext')}`);
  assert.equal(current.revision, beforeResize.revision + 1);
  assert.equal(current.markdown, beforeResize.markdown);
  assert.equal(current.nodes.find(n => n.id === image.id).attrs.src, beforeResize.nodes.find(n => n.id === image.id).attrs.src);
  assert.equal(await resized().getAttribute('aria-valuetext'), '10%');
  const compact = await imageBox();
  const near = (actual, target) => assert.ok(Math.abs(actual - target) < 1, `${actual} not near ${target}`);
  near(compact.width, original.width * 0.1); near(compact.height, original.height * 0.1);
  near(compact.x + compact.width / 2, original.x + original.width / 2);
  const resizeExport = await fetch(`${runtime.url}/api/tools/export`, { method: 'POST', headers, body: JSON.stringify({ expectedRevision: current.revision }) });
  assert.equal(resizeExport.status, 200, await resizeExport.clone().text());
  const preview = await context.newPage();
  await preview.setViewportSize(page.viewportSize());
  const canvas = await page.locator('.tiptap').boundingBox();
  const { html } = await resizeExport.json();
  await preview.setContent(`<main style="width:${canvas.width}px">${html}</main>`);
  const published = preview.locator('img[alt="local-image.png"]'); await published.waitFor();
  await published.evaluate(img => img.decode());
  const exportedBox = await published.boundingBox();
  near(exportedBox.width, compact.width); near(exportedBox.height, compact.height);
  assert.doesNotMatch(html, /调整图片大小|astryx-slider/);
  await preview.close();
  await resized().focus(); await page.keyboard.press('ArrowRight');
  assert.equal((await snapshot()).nodes.find(n => n.id === image.id).attrs.scale, 20);
  await page.keyboard.press('Home');
  assert.equal((await snapshot()).nodes.find(n => n.id === image.id).attrs.scale, 10);
  await page.keyboard.press('End');
  assert.equal((await snapshot()).nodes.find(n => n.id === image.id).attrs.scale, null);
  await page.keyboard.press('Escape'); await waitEditorFocus();
  await button('撤销').click();
  assert.equal((await snapshot()).nodes.find(n => n.id === image.id).attrs.scale, 10);
  await button('撤销').click();
  assert.equal((await snapshot()).nodes.find(n => n.id === image.id).attrs.scale, 20);

  // A template with intrinsic image width also scales down small images (never enlarges them).
  const templateId = current.doc.attrs.templateId;
  await op({ type: 'template', templateId: 'seneasy-blue-rule' });
  const intrinsicImage = page.locator('.tiptap img[alt="local-image.png"]');
  await intrinsicImage.evaluate(img => img.decode());
  const intrinsic = await intrinsicImage.boundingBox();
  await op({ type: 'resizeImage', nodeId: image.id, scale: 50 });
  const half = await intrinsicImage.boundingBox();
  near(half.width, intrinsic.width * 0.5); near(half.height, intrinsic.height * 0.5);
  await op({ type: 'template', templateId }, { type: 'resizeImage', nodeId: image.id, scale: 20 });

  const cancelledImage = await insert(paragraph.id);
  await item('图片').click();
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.getByRole('menu', { name: '新增区块样式', exact: true }).waitFor({ state: 'hidden' });
  assert.equal((await snapshot()).nodes.find(node => node.id === cancelledImage.id).type, 'paragraph');
  await button('撤销').click();

  // Insert all slots at once, then fill them independently in arbitrary order.
  const group = await insert(paragraph.id);
  await item('图片').hover();
  const photos = page.getByRole('menu', { name: '图片', exact: true });
  assert.equal(await photos.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 2);
  const beforeDialogs = dialogs;
  await item('三图 · 上一下二').click();
  const groupImages = block(group.id).locator('img'); await groupImages.nth(2).waitFor();
  assert.equal(beforeDialogs, dialogs);
  assert.deepEqual(await groupImages.evaluateAll(els => els.map(el => el.getAttribute('src'))), [blank, blank, blank]);
  const wide = path.join(project, 'winter-riverside.png');
  await sharp({ create: { width: 180, height: 100, channels: 3, background: '#53848b' } }).png().toFile(wide);
  await choosePhoto(page, groupImages.nth(2), wide);
  await groupImages.locator('xpath=self::img[@alt="winter-riverside.png"]').waitFor();
  await page.reload(); await groupImages.nth(2).waitFor();
  await continueEditing(page);
  assert.equal(await groupImages.first().getAttribute('src'), blank);
  await groupImages.nth(1).hover(); await page.locator('.photo-replace-mask').waitFor();
  await page.screenshot({ path: path.join(evidence, 'photo-placeholder-hover.png') });
  await choosePhoto(page, groupImages.first(), picture);
  await choosePhoto(page, groupImages.nth(1), path.resolve('fixtures/article-sample.png'));
  await groupImages.locator('xpath=self::img[@alt="article-sample.png"]').waitFor();
  const [hero, a, b] = await Promise.all([0,1,2].map(i => groupImages.nth(i).boundingBox()));
  assert.ok(hero.width > a.width * 1.9 && a.y === b.y && a.y > hero.y && b.x > a.x);
  assert.ok(await button('替换选中图片').isVisible());
  const subject = groupImages.nth(1); await subject.scrollIntoViewIfNeeded();
  const panBox = await subject.boundingBox(), start = await snapshot(), chooserCount = dialogs;
  const px = panBox.x + panBox.width / 2, py = panBox.y + panBox.height / 2;
  await page.mouse.move(px, py); await page.mouse.down(); await page.mouse.move(px + 40, py, { steps: 8 });
  assert.equal((await snapshot()).revision, start.revision, 'live pan does not write until released');
  await page.mouse.up();
  const crop = await snapshot(), pannedPhoto = crop.nodes.find(n => n.attrs.alt === 'article-sample.png' && n.attrs.cropX < 50);
  assert.ok(pannedPhoto); assert.equal(pannedPhoto.attrs.cropY, 50); assert.equal(crop.revision, start.revision + 1);
  assert.equal(dialogs, chooserCount); assert.equal(crop.markdown, start.markdown);
  await button('撤销').click(); assert.deepEqual((await snapshot()).doc, start.doc);
  await button('重做').click(); await page.reload(); await subject.waitFor();
  await continueEditing(page);
  const expectedPosition = `${pannedPhoto.attrs.cropX}% 50%`;
  assert.equal(await subject.evaluate(el => getComputedStyle(el).objectPosition), expectedPosition);
  const groupExport = await fetch(`${runtime.url}/api/tools/export`, { method: 'POST', headers, body: JSON.stringify({ expectedRevision: (await snapshot()).revision }) });
  assert.equal(groupExport.status, 200);
  const { html: groupHTML } = await groupExport.json(); assert.doesNotMatch(groupHTML, /更换图片|photo-replace-mask/);
  const copy = await context.newPage();
  await copy.setContent(`<main style="width:${(await page.locator('.tiptap').boundingBox()).width}px">${groupHTML}</main>`);
  const copyImages = copy.locator('img[alt="winter-riverside.png"]').last().locator('../..').locator('img');
  const boxes = async imgs => imgs.evaluateAll(async els => {
    await Promise.all(els.map(el => el.decode()));
    const rects = els.map(el => el.getBoundingClientRect());
    return rects.map(r => [r.x - rects[0].x, r.y - rects[0].y, r.width, r.height]);
  });
  assert.equal(await copyImages.nth(1).evaluate(el => getComputedStyle(el).objectPosition), expectedPosition);
  const originalBoxes = await boxes(groupImages), publishedBoxes = await boxes(copyImages);
  assert.equal(publishedBoxes.length, 3);
  for (let i = 0; i < 3; i++) originalBoxes[i].forEach((n, j) => near(n, publishedBoxes[i][j]));
  await copy.close(); await page.bringToFront();
  const lastPhotoId = await groupImages.nth(2).locator('..').getAttribute('data-node-id');
  const captioned = (await snapshot()).nodes.find(n => n.id === lastPhotoId);
  // Focus the active editing surface before asking the bridge to set the native clipboard selection.
  await block(paragraph.id).click();
  await op({ type: 'replaceImage', nodeId: captioned.id, assetId: captioned.attrs.src.slice(6), caption: '河岸全景' }, { type: 'select', nodeId: group.id, node: true });
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await page.keyboard.press(`${modifier}+x`); await block(group.id).waitFor({ state: 'detached' });
  // After cutting, the PM selection may be the next image. Paste at a text cursor, not over that selection.
  await op({ type: 'select', nodeId: paragraph.id, from: 0, to: 0 });
  await page.keyboard.press(`${modifier}+v`); await groupImages.nth(2).waitFor();
  assert.ok((await snapshot()).nodes.some(n => n.id === image.id), 'the neighbouring single photo is untouched');
  assert.deepEqual(await groupImages.evaluateAll(els => els.map(e => e.alt)), ['local-image.png', 'article-sample.png', 'winter-riverside.png']);
  assert.match(await block(group.id).textContent(), /河岸全景/);
  assert.equal(await subject.evaluate(el => getComputedStyle(el).objectPosition), expectedPosition);
  await openMenu(group.id); await item('删除此块').click();
  const previewSlot = await insert(paragraph.id);
  const beforePreview = (await snapshot()).doc;
  await item('其他样式').hover(); const extras = page.getByRole('dialog', { name: '其他样式' });
  const previews = extras.getByRole('button'); assert.equal(await previews.count(), 11);
  assert.deepEqual(await previews.locator('.locked-badge').allTextContents(), Array(11).fill('Pro'));
  await previews.filter({ hasText: '浆果双栏名片' }).click();
  const promotion = page.getByRole('dialog', { name: '升级到 WeStudio Pro' });
  await promotion.waitFor(); assert.equal(await promotion.getByRole('link').getAttribute('href'), 'https://westudio.airyanchen.cc/account');
  assert.equal(context.pages().length, 1); await promotion.getByRole('button', { name: '继续编辑' }).click();
  assert.deepEqual((await snapshot()).doc, beforePreview); assert.equal((await snapshot()).nodes.find(n=>n.id===previewSlot.id).type,'paragraph');
  // A concurrent edit of the placeholder must not be silently replaced by a chosen style.
  const changed = await insert(paragraph.id);
  await op({ type: 'replaceText', nodeId: changed.id, text: 'AI刚刚写入，必须保留。' });
  await item('提示块').click();
  assert.equal((await snapshot()).nodes.find(node => node.id === changed.id).text, 'AI刚刚写入，必须保留。');
  await page.getByRole('alert').filter({ hasText: '新增段落已被修改' }).waitFor();

  // Lists are one block even when their child text is under the pointer.
  current = await snapshot();
  const list = current.nodes.find(node => node.type === 'bulletList');
  const listParagraph = current.nodes.find(node => node.type === 'paragraph' && node.position > list.position && node.position < list.position + list.size);
  await page.mouse.move(5, 5); await block(listParagraph.id).hover();
  await page.waitForFunction(id => document.querySelector('.block-handle')?.dataset.blockId === id, list.id);
  await button('区块操作菜单').click(); await item('删除此块').click();
  assert.equal((await snapshot()).nodes.some(node => node.id === list.id), false);
  await button('撤销').click(); assert.ok((await snapshot()).nodes.some(node => node.id === list.id));

  // Reading outline: real headings, a continuous hover bridge, view-only chapter navigation.
  const beforeOutline = await snapshot();
  await button('展开文章目录').hover(); await page.locator('.outline-popover').waitFor();
  const headings = beforeOutline.nodes.filter(node => node.type === 'heading');
  assert.deepEqual(await page.locator('.outline-items button').allTextContents(), headings.map(node => node.text));
  const rail = await button('展开文章目录').boundingBox(), destination = await page.locator('.outline-items button').last().boundingBox();
  await page.mouse.move(rail.x + 10, rail.y + 12);
  await page.mouse.move(destination.x + 30, destination.y + destination.height / 2, { steps: 16 });
  assert.equal(await page.locator('.outline-popover').isVisible(), true, 'hovering across the gap must not collapse the outline');
  await page.locator('.outline-items button').last().click();
  assert.equal((await snapshot()).revision, beforeOutline.revision); assert.equal((await snapshot()).markdown, beforeOutline.markdown);
  assert.ok((await headingTop(headings.at(-1).id)) >= 80);
  await page.screenshot({ path: path.join(evidence, 'reading-outline.png') });
  await page.keyboard.press('Escape'); assert.equal(await page.locator('.outline-popover').count(), 0);
  await button('展开文章目录').focus(); await page.keyboard.press('ArrowDown');
  await page.locator('.outline-popover').waitFor(); await page.keyboard.press('Escape');

  // Tiptap title edits are reflected in the directory without a second model.
  const first = headings[0];
  await op({ type: 'replaceText', nodeId: first.id, text: '目录同步后的标题' });
  await button('展开文章目录').click();
  assert.equal(await page.locator('.outline-items button').first().innerText(), '目录同步后的标题');
  await page.keyboard.press('Escape');

  // Keyboard entry opens the exact same three actions, not another editing channel.
  await block(paragraph.id).click({ position: { x: 20, y: 10 } });
  const beforeShortcut = await snapshot();
  await page.keyboard.press('Alt+Shift+Enter'); await page.getByRole('menu', { name: '块操作', exact: true }).waitFor();
  assert.equal((await snapshot()).revision, beforeShortcut.revision);
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await page.getByRole('menu', { name: '新增区块样式', exact: true }).waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem' && document.activeElement.closest('[data-block-menu="styles"]') && document.activeElement.textContent.includes('普通段落'));
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await waitEditorFocus(); await page.keyboard.insertText('键盘插入引用。');
  assert.match((await snapshot()).markdown, /> 键盘插入引用/);

  // Small viewport: both layers stay in view and the touch/click directory path remains usable.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.studio').evaluate(el => { el.scrollTop = 0; });
  await button('展开文章目录').click(); await page.locator('.outline-popover').waitFor();
  const popup = await page.locator('.outline-popover').boundingBox();
  assert.ok(popup.x >= 0 && popup.x + popup.width <= 390);
  await page.locator('.outline-items button').last().click();
  const headerBottom = await page.locator('.editor-header').evaluate(el => el.getBoundingClientRect().bottom);
  const toolsBottom = await page.locator('.editor-tools').evaluate(el => el.getBoundingClientRect().bottom);
  assert.ok((await headingTop(headings.at(-1).id)) >= Math.max(headerBottom, toolsBottom), 'mobile chapter heading must not hide behind either sticky bar');
  await page.screenshot({ path: path.join(evidence, 'mobile-outline.png') });
  await page.keyboard.press('Escape');
  const mobile = await insert(paragraph.id);
  const menu = await page.getByRole('menu', { name: '新增区块样式', exact: true }).boundingBox();
  assert.ok(menu.x >= 0 && menu.x + menu.width <= 390 && menu.y >= 0 && menu.y + menu.height <= 844);
  await page.screenshot({ path: path.join(evidence, 'mobile-style-picker.png') });
  await page.keyboard.press('Escape');
  assert.ok((await snapshot()).nodes.some(node => node.id === mobile.id));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);

  const saved = await snapshot();
  await fetch(`${runtime.url}/api/tools/save`, { method: 'POST', headers, body: JSON.stringify({ expectedRevision: saved.revision }) });
  await page.reload(); await page.locator('.tiptap').waitFor();
  await continueEditing(page);
  assert.deepEqual((await snapshot()).doc, saved.doc);
  const exported = await fetch(`${runtime.url}/api/tools/export`, { method: 'POST', headers, body: JSON.stringify({ expectedRevision: saved.revision }) }).then(res => res.json());
  assert.doesNotMatch(exported.html, /data-block-ui|data-outline-ui|选择区块样式|区块操作菜单/);
  assert.deepEqual(errors, []);
  await context.close();
  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const touchPage = await touch.newPage(); touchPage.on('pageerror', error => errors.push(error.message));
  await touchPage.goto(`${runtime.url}/#token=${runtime.token}`); await touchPage.locator('.tiptap').waitFor();
  await continueEditing(touchPage);
  const beforeTouch = await snapshot();
  await touchPage.getByRole('button', { name: '展开文章目录', exact: true }).tap();
  await touchPage.locator('.outline-popover').waitFor();
  await touchPage.locator('.outline-items button').last().tap();
  await touchPage.getByRole('button', { name: '收起文章目录', exact: true }).tap();
  assert.equal((await snapshot()).revision, beforeTouch.revision);
  await touchPage.getByRole('button', { name: '夜间模式', exact: true }).tap();
  await touchPage.getByLabel('夜间阅读显示').waitFor();
  await touchPage.getByRole('button', { name: '展开文章目录', exact: true }).tap();
  await touchPage.locator('.outline-items button').last().tap();
  await touchPage.getByRole('button', { name: '收起文章目录', exact: true }).tap();
  await touchPage.getByRole('button', { name: '白天模式', exact: true }).tap();
  assert.equal((await snapshot()).revision, beforeTouch.revision);
  const touchFile = touchPage.waitForEvent('filechooser');
  await touchPage.locator(`.tiptap [data-node-id="${image.id}"]`).tap();
  await (await touchFile).setFiles([]);
  await touchPage.getByRole('button', { name: '区块操作菜单', exact: true }).tap();
  await touchPage.getByRole('menuitem', { name: '调整图片大小', exact: true }).tap();
  const touchControl = touchPage.getByRole('group', { name: '调整图片大小', exact: true });
  const controlRect = await touchControl.boundingBox();
  assert.ok(controlRect.x >= 0 && controlRect.x + controlRect.width <= 390);
  await touchPage.screenshot({ path: path.join(evidence, 'touch-image-scale-slider.png') });
  const marks = touchControl.getByTestId('slider-mark');
  assert.equal(await marks.count(), 10);
  const lastMark = await marks.last().boundingBox();
  await touchPage.touchscreen.tap(lastMark.x + lastMark.width / 2, lastMark.y + lastMark.height / 2);
  await touchPage.waitForFunction(id => document.querySelector(`[data-node-id="${id}"]`).style.width === '100%', image.id, { timeout: 3000 });
  assert.equal((await snapshot()).revision, beforeTouch.revision + 1);
  await touchPage.keyboard.press('Escape');
  await touchPage.locator(`.tiptap [data-node-id="${paragraph.id}"]`).tap({ position: { x: 20, y: 12 } });
  await touchPage.getByRole('button', { name: '区块操作菜单', exact: true }).tap();
  await touchPage.getByRole('menuitem', { name: '在下方插入块', exact: true }).tap();
  await touchPage.getByRole('menu', { name: '新增区块样式', exact: true }).waitFor();
  await touchPage.screenshot({ path: path.join(evidence, 'touch-style-picker.png') });
  const touchPhotos = touchPage.getByRole('menuitem', { name: '图片', exact: true });
  await touchPhotos.tap(); await touchPage.getByRole('menuitem', { name: '单图 · 原幅', exact: true }).waitFor();
  await touchPage.keyboard.press('ArrowDown');
  assert.equal(await touchPage.evaluate(() => document.activeElement.getAttribute('aria-label')), '三图 · 连拍');
  await touchPage.keyboard.press('Escape'); assert.ok(await touchPhotos.evaluate(el => document.activeElement === el));
  await touchPage.getByRole('menuitem',{name:'其他样式',exact:true}).tap();
  const touchSubmenu=touchPage.getByRole('dialog',{name:'其他样式',exact:true}); await touchSubmenu.waitFor();
  const subBounds=await touchSubmenu.boundingBox(); assert.ok(subBounds.x>=0 && subBounds.x+subBounds.width<=390 && subBounds.y>=0 && subBounds.y+subBounds.height<=844);
  const prePromo = await snapshot(); await touchSubmenu.getByRole('button',{name:'截图复刻小样式（Pro）'}).tap();
  await touchPage.getByRole('button',{name:'继续编辑'}).tap(); assert.deepEqual((await snapshot()).doc, prePromo.doc);
  // A cancelled touch restores the preview. A completed touch pan writes once, without opening the picker.
  const touchPair = await op({ type: 'insertBlock', afterId: paragraph.id, block: 'photoGroup', layout: 'pair',
    images: [0, 1].map(() => ({ assetId: pannedPhoto.attrs.src.slice(6) })) });
  const touchGroup = touchPair.nodes.find(n => n.type === 'photoGroup');
  const touchImg = touchPage.locator(`[data-node-id="${touchGroup.id}"] img`).first();
  await touchImg.scrollIntoViewIfNeeded(); await touchImg.evaluate(img => img.decode());
  const rect = await touchImg.boundingBox(), tx = rect.x + rect.width / 2, ty = rect.y + rect.height / 2;
  const cdp = await touch.newCDPSession(touchPage); let touchChoosers = 0;
  touchPage.on('filechooser', () => { touchChoosers++; });
  for (const end of ['touchCancel', 'touchEnd']) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tx, y: ty }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: tx - 30, y: ty }] });
    await cdp.send('Input.dispatchTouchEvent', { type: end, touchPoints: [] });
    assert.equal((await snapshot()).revision, touchPair.revision + Number(end === 'touchEnd'));
    if (end === 'touchCancel') assert.equal(await touchImg.evaluate(el => getComputedStyle(el).objectPosition), '50% 50%');
  }
  assert.equal(touchChoosers, 0); await cdp.detach();
  const beforeMany = await snapshot(), oldIds = new Set(beforeMany.nodes.map(node => node.id));
  await op(...Array.from({ length: 36 }, (_, i) => ({ type: 'insertBlock', block: 'paragraph', text: `更多章节 ${i + 1}` })));
  const additional = (await snapshot()).nodes.filter(node => node.type === 'paragraph' && !oldIds.has(node.id));
  await op(...additional.map(node => ({ type: 'setBlock', nodeId: node.id, block: 'h2' })));
  await touchPage.getByRole('button', { name: '展开文章目录', exact: true }).tap();
  assert.equal(await touchPage.locator('.outline-items button').count(), (await snapshot()).nodes.filter(node => node.type === 'heading').length);
  assert.equal(await touchPage.locator('.outline-rail i').count(), 16);
  await touchPage.locator('.outline-items button').last().tap();
  assert.equal(await touchPage.locator('.outline-rail i[data-current="true"]').count(), 1, 'later chapters still have a current marker on a compressed rail');
  await touchPage.getByRole('button', { name: '收起文章目录', exact: true }).tap();

  // Long articles keep the wrapping formatting bar usable in both scroll layouts.
  const tools = touchPage.getByRole('toolbar', { name: '文字与段落工具' });
  for (const width of [1440, 390]) {
    await touchPage.setViewportSize({ width, height: 844 });
    const scroller = touchPage.locator(width === 390 ? '.studio' : '.editor-stage');
    await scroller.evaluate(el => { el.scrollTop = 0; });
    const headerY = (await touchPage.locator('.editor-header').boundingBox()).y;
    const before = await touchPage.locator('.tiptap').boundingBox();
    await scroller.evaluate(el => { el.scrollTop = 480; });
    const after = await touchPage.locator('.tiptap').boundingBox();
    assert.ok(before.y - after.y > 400, 'body actually scrolls');
    assert.equal((await touchPage.locator('.editor-header').boundingBox()).y, headerY);
    const anchor = touchPage.locator(width === 390 ? '.editor-header' : '.editor-stage');
    const rect = await anchor.boundingBox(), { y } = await tools.boundingBox();
    assert.ok(Math.abs(y - (width === 390 ? rect.y + rect.height : rect.y)) <= 1, 'formatting toolbar stays at the top of the reading area');
    await tools.locator('summary').tap();
    await tools.getByRole('button', { name: '16', exact: true }).waitFor();
    await touchPage.keyboard.press('Escape');
    const heading = '.tiptap [role="heading"], .tiptap :is(h1,h2,h3,h4)';
    await touchPage.getByRole('button', { name: '展开文章目录', exact: true }).tap();
    await touchPage.locator('.outline-items button').nth(14).tap();
    const dest = await touchPage.locator(heading).nth(14).boundingBox(), toolBox = await tools.boundingBox();
    assert.ok(dest.y >= toolBox.y + toolBox.height && dest.y < 844, 'chapter jump lands below the toolbar and inside the viewport');
    await touchPage.getByRole('button', { name: '收起文章目录', exact: true }).tap();
  }
  assert.deepEqual(errors, []);
  await fs.writeFile(path.join(evidence, 'results.json'), JSON.stringify({ passed: true, checks: ['three block actions', 'text/handle hover corridor', 'insert before/after', 'picker dismiss preserves blank', 'five basic styles only', 'same-node conversion', 'local image chooser/cancel', 'concurrent content protection', 'undo/redo', 'nested blocks/lists', 'hover/click/keyboard outline', 'real-time headings', 'view-only navigation', 'mobile bounds/sticky header', 'sticky formatting bar and unoccluded chapter jumps on desktop/mobile', 'save/restore', 'UI excluded from copy', 'real touch emulation', 'long outline compressed current marker'], errors }, null, 2));
  console.log(`Block UI acceptance PASSED. Evidence: ${evidence}`);
} finally {
  await browser?.close(); await runtime?.close(); await fs.rm(project, { recursive: true, force: true });
}
