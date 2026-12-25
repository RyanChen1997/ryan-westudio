import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { uploadClipboardImage, clipboardImageLimit } from '../modules/editor/tools/clipboard-image-upload.mjs';
import { hostClipboardImages } from '../modules/editor/gui/clipboard-image-host.mjs';

const png = await readFile(new URL('../fixtures/article-sample.png',import.meta.url));
const primary = 'https://img-upload.qisimiaoxiang.site/api/img/upload';
const secondary = 'https://imgdrop.dev/api/img/upload';
const backupURL = 'https://test.public.blob.vercel-storage.com/i/sample.png';
const signal = new AbortController().signal;
function link(bytes, format = 'png') {
  const expiry = Date.now() + 120000;
  return {
    url: 'https://img-upload.qisimiaoxiang.site/i/ws-' + expiry + '-' + 'a'.repeat(32) + '.' + format,
    mime: 'image/' + format, bytes, expiresAt: new Date(expiry).toISOString(), ttlSeconds: 120,
  };
}
function backup() {
  return Response.json({url:backupURL, mime:'image/png', expiresAt:new Date(Date.now()+86400000).toISOString()});
}
test('copy sends one original file to the primary first, including large images and GIF', async t => {
  for (const [data,isGif] of [[png,false],[Buffer.alloc(clipboardImageLimit),false],[Buffer.from('GIF89a'),true]]) {
    const fn=t.mock.method(globalThis,'fetch',async (address,opt)=>{
      assert.equal(address,primary);
      assert.equal(opt.redirect,'error');
      assert.deepEqual([...opt.body.keys()],['file']);
      const file=opt.body.get('file');
      assert.deepEqual(Buffer.from(await file.arrayBuffer()),data);
      return Response.json(link(data.length,isGif?'gif':'png'),{status:201});
    });
    const result=await uploadClipboardImage(data,signal,isGif);
    assert.equal(result.provider,'primary');
    assert.equal(fn.mock.callCount(),1);
    fn.mock.restore();
  }
  assert.equal(clipboardImageLimit,12*1024*1024);
  const fn=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected')});
  await assert.rejects(uploadClipboardImage(Buffer.alloc(clipboardImageLimit+1),signal),/12 MiB/);
  assert.equal(fn.mock.callCount(),0);
});
test('HTTP, invalid attachment, expiry, capacity, timeout and connection failures all try ImgDrop next', async t => {
  const ok=link(png.length);
  for (const fail of [
    ()=>new Response(null,{status:507}),()=>new Response(null,{status:503}),
    ()=>new Response('bad json'),()=>{throw new TypeError('offline')},
    ()=>{throw new DOMException('expired','TimeoutError')},
    ...[{url:ok.url+'?key=bad'},{url:ok.url.replace('qisimiaoxiang.site','example.com')},
      {expiresAt:new Date(0).toISOString()},{mime:'text/html'},{ttlSeconds:500},{bytes:1}]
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
test('six CSS images and one body picture are deduplicated per click, never across clicks', async t=>{
  const dom=new JSDOM('');
  globalThis.document=dom.window.document;
  t.after(()=>{dom.window.close();delete globalThis.document});
  const u=i=>'data:image/png;base64,'+Buffer.from([i]).toString('base64');
  const html=Array.from({length:6},(_,i)=>'<section style="background-image:url('+u(i)+')"></section>').join('')+
    '<img src="'+u(6)+'" data-src="'+u(6)+'"><p>正文</p>';
  const input={html,text:'正文'};
  let n=0;
  const send=async()=>({provider:'primary',url:'https://img-upload.qisimiaoxiang.site/'+(++n)+'.png',expiresAt:Date.now()+120000});
  const copy=upload=>hostClipboardImages(input,{signal,verify(){},onProgress(){},upload});
  const first=await copy(send),second=await copy(send);
  assert.equal(n,14);
  assert.notEqual(first.html,second.html);
  assert.equal(first.text,'正文');
  assert.equal(first.html.includes('data:image'),false);
  assert.equal(first.html.split('url(https://img-upload.qisimiaoxiang.site/').length,7);
  const result=await copy(async()=>({...await send(),expiresAt:Date.now()+5000}));
  assert.equal(result.html,html);
  assert.deepEqual(result.imagesHosted,{total:7,backup:0,inline:7});
});
