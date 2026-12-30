import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { parseMarkdown } from '../modules/editor/core/markdown.mjs';
import { prepareClipboard, exportArticle } from '../modules/editor/export/index.mjs';
import { prepareTransferImage } from '../modules/editor/export/transfer-image.mjs';
import { uploadClipboardImage, clipboardImageLimit } from '../modules/editor/tools/clipboard-image-upload.mjs';
import { hostClipboardImages } from '../modules/editor/gui/clipboard-image-host.mjs';

const png = await sharp(await readFile(new URL('../fixtures/article-sample.png',import.meta.url))).ensureAlpha(0.5).png().toBuffer();
const primary = 'https://img-upload.qisimiaoxiang.site/api/img/upload';
const secondary = 'https://imgdrop.dev/api/img/upload';
const backupURL = 'https://test.public.blob.vercel-storage.com/i/sample.png';
const signal = new AbortController().signal;
function link(bytes, format = 'png', ttlSeconds = 240) {
  const expiry = Date.now() + ttlSeconds * 1000;
  return {
    url: 'https://img-upload.qisimiaoxiang.site/i/ws-' + expiry + '-' + 'a'.repeat(32) + '.' + format,
    mime: format === 'jpg' ? 'image/jpeg' : 'image/' + format, bytes, expiresAt: new Date(expiry).toISOString(), ttlSeconds,
  };
}
function backup() {
  return Response.json({url:backupURL, mime:'image/png', expiresAt:new Date(Date.now()+86400000).toISOString()});
}
test('opaque clipboard copies use a smaller full-size JPEG with matching bytes on both hosts', async t => {
  const raw = {width:480,height:320,channels:3};
  const photo = await sharp(randomBytes(raw.width*raw.height*3),{raw}).png().toBuffer();
  const saved = Buffer.from(photo);
  const encoded = await prepareTransferImage(photo);
  assert.equal(encoded.mime,'image/jpeg');
  assert.equal('image.'+encoded.ext,'image.jpg');
  assert.ok(encoded.bytes.length < photo.length * 0.5);
  const {format,width,height} = await sharp(encoded.bytes).metadata();
  assert.deepEqual([format,width,height],['jpeg',raw.width,raw.height]);
  const sent = [];
  let fallback = false;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    const file = options.body.get('file');
    sent.push({url,bytes:Buffer.from(await file.arrayBuffer()),mime:file.type,name:file.name});
    if (url === primary) return Response.json(link(file.size,fallback?'png':'jpg'));
    return Response.json({url:backupURL.replace('.png','.jpg'),mime:'image/jpeg',expiresAt:new Date(Date.now()+86400000).toISOString()});
  });
  assert.equal((await uploadClipboardImage(photo,signal)).provider,'primary');
  fallback = true; // Mismatched extension and MIME cannot be accepted for the primary.
  assert.equal((await uploadClipboardImage(photo,signal)).provider,'imgdrop');
  assert.deepEqual(sent.map(item=>item.url),[primary,primary,secondary]);
  for (const item of sent) {
    assert.equal(item.mime,encoded.mime);
    assert.equal(item.name,'image.'+encoded.ext);
    assert.deepEqual(item.bytes,encoded.bytes);
  }
  assert.deepEqual(photo,saved);
});
test('all opaque images use JPEG even when larger, transparent pixels and GIF stay intact', async () => {
  const raw = {width:240,height:200,channels:3};
  const image = sharp(randomBytes(raw.width*raw.height*3),{raw});
  const opaque = await image.clone().ensureAlpha().png().toBuffer();
  const transparent = await image.clone().ensureAlpha(0.65).png().toBuffer();
  assert.equal((await prepareTransferImage(opaque)).mime,'image/jpeg');
  assert.deepEqual((await prepareTransferImage(transparent)).bytes,transparent);
  const tiny = await sharp({create:{width:1,height:1,channels:3,background:'blue'}}).png().toBuffer();
  const encoded = await prepareTransferImage(tiny);
  assert.equal(encoded.mime,'image/jpeg');
  assert.ok(encoded.bytes.length > tiny.length);
  assert.deepEqual((await prepareTransferImage(png)).bytes,png);
  const gif = await image.clone().gif().toBuffer();
  assert.deepEqual(await prepareTransferImage(gif),{bytes:gif,mime:'image/gif',ext:'gif'});
});
test('a stale revision during encoding stops upload before either provider', async t => {
  const fn=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected')});
  await assert.rejects(uploadClipboardImage(png,signal,()=>{throw Error('stale');}),/stale/);
  assert.equal(fn.mock.callCount(),0);
});
test('transparent PNG and GIF bytes survive upload and the host size limit still applies', async t => {
  const gif = await sharp(png).gif().toBuffer();
  const atLimit = Buffer.alloc(clipboardImageLimit);
  gif.copy(atLimit);
  for (const [data,isGif] of [[png,false],[atLimit,true],[gif,true]]) {
    const fn=t.mock.method(globalThis,'fetch',async (address,opt)=>{
      assert.equal(address,primary);
      assert.equal(opt.redirect,'error');
      assert.deepEqual([...opt.body.keys()],['file']);
      const file=opt.body.get('file');
      assert.deepEqual(Buffer.from(await file.arrayBuffer()),data);
      return Response.json(link(data.length,isGif?'gif':'png'),{status:201});
    });
    const result=await uploadClipboardImage(data,signal);
    assert.equal(result.provider,'primary');
    assert.equal(fn.mock.callCount(),1);
    fn.mock.restore();
  }
  assert.equal(clipboardImageLimit,12*1024*1024);
  const fn=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected')});
  await assert.rejects(uploadClipboardImage(Buffer.concat([atLimit,Buffer.alloc(1)]),signal),/12 MiB/);
  assert.equal(fn.mock.callCount(),0);
});
test('a two-minute response is still accepted while the image host rolls out', async t => {
  const fn = t.mock.method(globalThis,'fetch',async address => {
    assert.equal(address,primary);
    return Response.json(link(png.length,'png',120),{status:201});
  });
  assert.equal((await uploadClipboardImage(png,signal)).provider,'primary');
  assert.equal(fn.mock.callCount(),1);
});
test('HTTP, invalid attachment, expiry, capacity, timeout and connection failures all try ImgDrop next', async t => {
  const ok=link(png.length);
  for (const fail of [
    ()=>new Response(null,{status:507}),()=>new Response(null,{status:503}),
    ()=>new Response('bad json'),()=>{throw new TypeError('offline')},
    ()=>{throw new DOMException('expired','TimeoutError')},
    ...[{url:ok.url+'?key=bad'},{url:ok.url.replace('qisimiaoxiang.site','example.com')},
      {expiresAt:new Date(0).toISOString()},{mime:'text/html'},{ttlSeconds:500},{ttlSeconds:120},
      {...link(png.length,'png',300),ttlSeconds:240},{bytes:1}]
      .map(changes=>()=>Response.json({...ok,...changes})),
  ]) {
    const fn=t.mock.method(globalThis,'fetch',async (url,opt)=>{
      if(url===primary) return fail();
      assert.equal(url,secondary);
      assert.equal(opt.body.get('expiry'),'1d');
      return backup();
    });
    const out=await uploadClipboardImage(png,signal);
    assert.equal(out.provider,'imgdrop');
    assert.equal(out.url,backupURL);
    assert.deepEqual(fn.mock.calls.map(x=>x.arguments[0]),[primary,secondary]);
    fn.mock.restore();
  }
});
test('cancelled copy does not expose the file to the secondary',async t=>{
  const controller=new AbortController();
  const fn=t.mock.method(globalThis,'fetch',async()=>{controller.abort();throw controller.signal.reason});
  await assert.rejects(uploadClipboardImage(png,controller.signal),{name:'AbortError'});
  assert.equal(fn.mock.callCount(),1);
});
test('copy uploads only used files once per click and renders fresh links in CSS and images', async () => {
  const doc = parseMarkdown(':::masthead\n题头\n:::\n\n# 标题\n\n正文\n\n## 第二章\n\n![图](asset:a "图注")\n\n![重复](asset:a)', 'blue-swatches');
  const snapshot = { doc, revision: 4 };
  const store = { readAsset: async () => png, writeExport: async () => {} };
  const { output, readers } = await prepareClipboard(snapshot, store);
  assert.equal(readers.size, 8);
  assert.equal(output.images.length, 8);
  assert.ok(!JSON.stringify(output).includes('base64'));
  assert.deepEqual(await readers.get('a')(), png);
  const exported = await exportArticle(snapshot, store);
  assert.equal(output.text, exported.text);
  assert.match(output.text, /图注/);
  let n = 0;
  const send = async () => ({provider:'primary',url:primary + '/' + (++n) + '.png',expiresAt:Date.now()+240000});
  const copy = (upload, inline) => hostClipboardImages({ ...output, doc }, {signal, verify(){}, onProgress(){}, upload, inline});
  const first = await copy(send), second = await copy(send);
  assert.equal(n,16);
  assert.notEqual(first.html,second.html);
  assert.equal(first.text,exported.text);
  assert.equal(first.html.includes('data:image'),false);
  assert.equal(first.html.split('url(' + primary).length,7);
  const inline = async ref => {
    const id = output.images.find(image => image.ref === ref).id;
    return 'data:image/png;base64,' + (await readers.get(id)()).toString('base64');
  };
  const result = await copy(async()=>({...await send(),expiresAt:Date.now()+5000}), inline);
  assert.equal(result.html,exported.html);
  assert.deepEqual(result.imagesHosted,{total:8,backup:0,inline:8});
});

test('many large pictures never enter the copy response or the plaintext parser', async () => {
  const doc = parseMarkdown('开头\n\n' + Array.from({length:61}, (_,i) => '![图](asset:' + i + ')').join('\n\n') + '\n\n结尾', 'ink-chapter');
  const { output, readers } = await prepareClipboard({ doc, revision:1 }, {
    readAsset() { assert.fail('image bytes are only needed when uploading'); },
    writeExport() { assert.fail('copy must not write export.json'); },
  });
  assert.equal(readers.size,61);
  assert.ok(JSON.stringify(output).length < 5000);
  let uploads = 0;
  const result = await hostClipboardImages({ ...output, doc }, {
    signal, verify(){}, onProgress(){},
    async upload(id) {
      uploads++;
      return {provider:'primary',url:primary+'/'+id+'.png',expiresAt:Date.now()+240000};
    },
  });
  assert.equal(uploads,61);
  assert.equal(result.imagesHosted.inline,0);
  assert.match(result.text,/开头\s+结尾/);
  assert.equal(result.html.match(/<img /g).length,61);
});
