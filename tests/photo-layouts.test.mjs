import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { load } from 'cheerio';
import { installDOM } from './helpers.mjs';
import { ProjectStore } from '../modules/editor/core/store.mjs';
import { EditorSession } from '../modules/editor/core/session.mjs';
import { photoLayouts, photoCount } from '../modules/editor/core/insert-presets.mjs';
import { exportArticle } from '../modules/editor/export/index.mjs';
import { inspectExportContract } from './export-contract.mjs';
installDOM();

const run = (session, ...operations) => session.execute({ expectedRevision: session.revision, operations });
async function setup(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'insert-presets-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const store = new ProjectStore(directory), markdown = '# 通讯\n\n> 甲段\n>\n> 乙段';
  const session = new EditorSession(await store.open({ markdown, sourceMarkdown: markdown, templateId: 'apricot-notes' }));
  t.after(() => session.destroy());
  return { session, store, directory };
}
for (const layout of photoLayouts.filter(x => x.id !== 'single' && !x.variable)) test(`photo groups: ${layout.name} stays inside panel, not quotation`, async t => {
  const { session, store, directory } = await setup(t);
  const asset = await store.addAsset(await fs.readFile('fixtures/article-sample.png')); session.assets = store.assets;
  const images = Array.from({ length: photoCount(layout) }, (_, i) => ({ assetId: asset.id, alt: `照片${i}`, caption: `图注${i}` }));
  const afterId = session.snapshot().nodes.find(n => n.text === '甲段').id;
  const before = run(session, { type: 'insertBlock', block: 'paragraph', afterId });
  const nodeId = before.nodes.find(n => n.type === 'paragraph' && !n.text).id;
  const convert = { type: 'convertBlock', nodeId, block: 'photoGroup', layout: layout.id, images };
  assert.throws(() => run(session, { ...convert, images: [] }), /数量/);
  assert.throws(() => run(session, { ...convert, images: images.map(() => ({ assetId: 'missing' })) }), /资源不存在/);
  const grouped = run(session, convert);
  const panel = grouped.doc.content.find(n => n.type === 'designPanel');
  assert.deepEqual(panel.content.filter(n => n.type !== 'heading').map(n => n.type), ['blockquote', 'photoGroup', 'blockquote']);
  assert.deepEqual(grouped.nodes.filter(n => n.type === 'image').map(n => n.attrs.alt), images.map(n => n.alt));
  assert.deepEqual(run(session, { type: 'undo' }).doc, before.doc);
  assert.deepEqual(run(session, { type: 'redo' }).doc, grouped.doc);
  await store.save(session.snapshot(), 0);
  const restored = await new ProjectStore(directory).open();
  assert.deepEqual(restored.doc, grouped.doc); assert.deepEqual(restored.sourceValidation, before.sourceValidation);
  const { html } = await exportArticle(restored, store); assert.deepEqual(inspectExportContract(restored, html).errors, []);
  const switched = run(session, { type: 'template', templateId: 'ink-chapter' });
  assert.equal(switched.markdown, grouped.markdown); assert.equal(switched.nodes.some(n => n.type === 'photoGroup'), false);
  assert.deepEqual(switched.nodes.filter(n => n.type === 'image').map(n => n.id), grouped.nodes.filter(n => n.type === 'image').map(n => n.id));
  assert.deepEqual(run(session, { type: 'undo' }).doc, grouped.doc);
});

test('swipe galleries grow from one photo, retain order and export without editor widgets', async t => {
  const { session, store, directory } = await setup(t);
  const asset = await store.addAsset(await fs.readFile('fixtures/article-sample.png'));
  session.assets = store.assets;
  const photos = Array.from({ length: 121 }, (_, i) => ({ assetId: asset.id, alt: '第' + i + '张', caption: '图注 ' + i }));
  const afterId = session.snapshot().nodes.find(n => n.text === '甲段').id;
  const insert = { type: 'insertBlock', block: 'photoGroup', layout: 'swipe', afterId };
  assert.throws(() => run(session, { ...insert, images: [] }), /数量/);
  const single = run(session, { type: 'title', text: '滑动相册' }, { ...insert, images: photos.slice(0, 1) });
  const find = s => s.nodes.find(n => n.type === 'photoGroup');
  const images = s => s.nodes.filter(n => n.type === 'image');
  const append = { type:'appendPhotos', nodeId:find(single).id, images:photos.slice(1) };
  assert.throws(() => run(session, { ...append, images: [photos[0], {assetId:'missing'}] }), /资源/);
  assert.throws(() => run(session, { ...append, images: [] }), /数量/);
  assert.deepEqual(session.snapshot().doc, single.doc);
  const all = run(session, append);
  assert.deepEqual(images(all).map(n => n.attrs.alt), photos.map(p => p.alt));
  assert.deepEqual(run(session, { type:'undo' }).doc, single.doc);
  assert.deepEqual(run(session, { type:'redo' }).doc, all.doc);
  const first = images(all)[0];
  const move = {type:'movePhoto',nodeId:first.id,direction:1};
  assert.throws(() => run(session, { ...move, direction:-1 }), /边界/);
  assert.throws(() => run(session, {type:'positionPhoto',nodeId:first.id,x:0,y:0}), /完整照片/);
  const shifted = run(session, move);
  assert.equal(images(shifted)[1].id, first.id);
  assert.equal(images(shifted)[1].attrs.caption, first.attrs.caption);
  const switched = run(session, {type:'template',templateId:'beijing-art-calendar'});
  assert.equal(find(switched).id, find(single).id);
  assert.equal(switched.markdown, shifted.markdown);
  await store.save(switched,0);
  const restored = await new ProjectStore(directory).open();
  assert.deepEqual(restored.doc, switched.doc);
  const { html } = await exportArticle(restored,store);
  assert.deepEqual(inspectExportContract(restored, html).errors, []);
  const check = markup => {
    assert.match(markup,/overflow-x:auto/);
    assert.doesNotMatch(markup,/data-block-ui|<button|<script|添加照片/);
    const $ = load(markup,null,false);
    assert.deepEqual($('img').toArray().map(n=>n.attribs.alt), images(switched).map(n=>n.attrs.alt));
  };
  check(html);
});

test('fixed grids still reject wrong counts and variable-gallery operations', async t => {
  const { session, store } = await setup(t);
  const asset = await store.addAsset(await fs.readFile('fixtures/article-sample.png'));
  session.assets = store.assets;
  const photo = { assetId: asset.id };
  const insert = { type: 'insertBlock', block: 'photoGroup', layout: 'pair' };
  for (const count of [1,3,5]) assert.throws(() => run(session, { ...insert, images: Array(count).fill(photo) }), /数量/);
  const pair = run(session, { ...insert, images: [photo,photo] });
  const id = type => pair.nodes.find(n=>n.type===type).id;
  assert.throws(() => run(session, { type:'appendPhotos',nodeId:id('photoGroup'),images:[photo] }), /滑动图组/);
  assert.throws(() => run(session, { type:'movePhoto',nodeId:id('image'),direction:1 }), /滑动图组/);
  assert.throws(() => run(session, { type:'deleteNode',nodeId:id('image') }), /照片与版式/);
  assert.deepEqual(session.snapshot().doc, pair.doc);
});

test('photo crop: validated per slot, visual only, reset on new asset or template', async t => {
  const { session, store } = await setup(t);
  const a = await store.addAsset(await fs.readFile('fixtures/article-sample.png'));
  const b = await store.addAsset(await sharp({create:{width:16,height:32,channels:3,background:'#246'}}).png().toBuffer()); session.assets = store.assets;
  const before = run(session, { type: 'insertBlock', block: 'photoGroup', layout: 'pair', images: [a, a].map(() => ({ assetId: a.id })) });
  const [left, right] = before.nodes.filter(n => n.type === 'image');
  const pan = { type: 'positionPhoto', nodeId: left.id, x: 0, y: 50 };
  for (const x of [null, '5', -1, 20.5, 101]) assert.throws(() => run(session, pan, { ...pan, x }), /取景/);
  assert.deepEqual(session.snapshot().doc, before.doc);
  const crop = run(session, pan);
  assert.equal(crop.markdown, before.markdown); assert.equal(crop.nodes.find(n => n.id === right.id).attrs.cropX, 50);
  const replace = { type: 'replaceImage', nodeId: left.id, assetId: a.id, caption: '修改图注' };
  const xOf = state => state.nodes.find(n => n.id === left.id).attrs.cropX;
  assert.equal(xOf(run(session, replace)), 0); assert.equal(xOf(run(session, { ...replace, assetId: b.id })), 50);
  assert.equal(xOf(run(session, { type: 'undo' })), 0);
  assert.equal(xOf(run(session, { type: 'template', templateId: 'ink-chapter' })), 50);
  assert.throws(() => run(session, pan), /只能调整图组/);
});

test('locked gallery previews expose no insertable guides, personal styles or welcome banners', async t => {
  const { session } = await setup(t), before = session.snapshot();
  for (const op of [{block:'card', guide:'berry'}, {block:'personalStyle'}, {block:'welcomeBanner'}]) {
    assert.throws(() => run(session, {type:'insertBlock', ...op}));
  }
  assert.equal(session.revision, before.revision); assert.deepEqual(session.snapshot().doc, before.doc);
});

test('direct gallery insertion splits quotes but preserves the frame; single images remain valid inside lists', async t => {
  const { session, store } = await setup(t);
  const asset = await store.addAsset(await fs.readFile('fixtures/article-sample.png')); session.assets = store.assets;
  const image = { assetId: asset.id };
  const afterId = session.snapshot().nodes.find(n => n.text === '甲段').id;
  const current = run(session, { type: 'insertBlock', block: 'photoGroup', layout: 'pair', images: [image, image], afterId });
  assert.deepEqual(current.doc.content.find(n => n.type === 'designPanel').content.slice(-3).map(n => n.type), ['blockquote', 'photoGroup', 'blockquote']);
  const list = new EditorSession({ ...current, doc: { ...current.doc, content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '列表' }] }, { type: 'paragraph' }] }] }] } });
  t.after(() => list.destroy());
  const nodeId = list.snapshot().nodes.find(n => n.type === 'paragraph' && !n.text).id;
  run(list, { type: 'convertBlock', nodeId, block: 'image', ...image });
  assert.equal(list.snapshot().nodes.find(n => n.id === nodeId).type, 'image');
});
