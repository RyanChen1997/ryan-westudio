import { continueEditing } from './promotion.mjs';

import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { chromium } from 'playwright';
import { load } from 'cheerio';
import sharp from 'sharp';
import { createEditorServer } from '../modules/editor/tools/server.mjs';

const dir = await fs.mkdtemp(path.join(os.tmpdir(),'westudio-host-copy-test-'));
const fixture = path.join(dir,'input');
await fs.mkdir(fixture);
await sharp({create:{width:480,height:320,channels:4,background:'#d2dadf80'}})
  .png().toFile(path.join(fixture,'image-0.png'));
await sharp(randomBytes(480*320*3),{raw:{width:480,height:320,channels:3}})
  .png().toFile(path.join(fixture,'image-1.png'));
const markdown = '测试说明，包含真实图片和原样保留的示例串 `data:image/png;base64,YWJj`。\n\n' +
  '![第一张](image-0.png "图注保留")\n\n![重复使用](image-0.png)\n\n![第二张](image-1.png)\n';
const project = path.join(dir,'project');
const endpoint = 'https://imgdrop.dev/api/img/upload';
const originalFetch = globalThis.fetch;
const hosted = index => `https://preview.public.blob.vercel-storage.com/i/proof-${index}.${index?'jpg':'png'}`;
const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = process.env.CHROME_PATH || await fs.stat(systemChrome).then(() => systemChrome, () => undefined);
let browser, runtime;
try {
  runtime = await createEditorServer({ project, port:0, markdown, sourceMarkdown:markdown,
    assetDirs:[fixture], templateId:'ink-chapter' });
  browser = await chromium.launch({ headless: true, ...(chrome ? { executablePath: chrome } : {}) });
  const page = await browser.newPage({ viewport:{width:1440,height:1000} });
  const errors = [], posts = [], attempts = [];
  let healthy = false, jpeg;
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.clipboardReceipts = [];
    Object.defineProperty(navigator,'clipboard',{ value:{
      async write([item]) {
        const [html,text] = await Promise.all(['text/html','text/plain'].map(async type => (await item.getType(type)).text()));
        window.clipboardReceipts.push({html,text});
      },
    }});
  });

  let releaseInitial;
  const initialHold = new Promise(resolve => { releaseInitial=resolve; });
  let failInitial = true, failAll = false, holdRace = false, releaseRace;
  const raceHold = new Promise(resolve => { releaseRace=resolve; });
  globalThis.fetch = async (url, options) => {
    if (String(url) === 'https://img-upload.qisimiaoxiang.site/api/img/upload') {
      const file = options.body.get('file');
      attempts.push(file.size);
      if (file.type==='image/jpeg') jpeg=Buffer.from(await file.arrayBuffer());
      if (!healthy) return new Response('full', { status: 507 });
      const until = Date.now() + 240000;
      const name = 'ws-' + until + '-' + attempts.length.toString(16).padStart(32,'0') + (file.type==='image/jpeg'?'.jpg':'.png');
      return Response.json({url:'https://img-upload.qisimiaoxiang.site/i/' + name, mime:file.type, bytes:file.size,
        ttlSeconds:240, expiresAt:new Date(until).toISOString()}, {status:201});
    }
    if (String(url) !== endpoint) return originalFetch(url, options);
    assert.equal(options.method, 'POST');
    const file=options.body.get('file');
    assert.equal(options.body.get('expiry'),'1d');
    const bytes=Buffer.from(await file.arrayBuffer());
    const index=file.type==='image/jpeg'?1:0;
    assert.equal(file.name,index?'image.jpg':'image.png');
    if (index) assert.deepEqual(bytes,jpeg);
    else {
      const hash=createHash('sha256').update(bytes).digest('hex');
      assert.ok(runtime.store.current.doc.content.some(n=>n.type==='image'&&n.attrs.src==='asset:'+hash));
    }
    posts.push(index);
    if (holdRace) await raceHold;
    if (failInitial) await initialHold;
    if (failAll || (failInitial && index===1)) return new Response('busy',{status:503});
    return Response.json({url:hosted(index),expiresAt:new Date(Date.now()+86400000).toISOString(),mime:file.type},{status:201});
  };

  const headers = {Authorization:`Bearer ${runtime.token}`,'Content-Type':'application/json'};
  const api = async (endpoint, method, body) => {
    const response=await fetch(runtime.url+'/api/tools/'+endpoint,{method,headers,body:JSON.stringify(body)});
    assert.equal(response.status,200,await response.clone().text());
    return response.json();
  };
  const directAttempt = await fetch(runtime.url+'/api/clipboard/images',{
    method:'POST',headers:{Authorization:`Bearer ${runtime.token}`,'Content-Type':'image/png','X-Article-Revision':'0'},body:await fs.readFile(path.join(fixture,'image-0.png')),
  });
  assert.equal(directAttempt.status,409);
  assert.equal(posts.length,0,'a non-editor client cannot use the image relay');
  await page.goto(`${runtime.url}/#token=${runtime.token}`);
  await continueEditing(page);
  await page.locator('.tiptap').waitFor();
  const copy = page.getByRole('button',{name:'复制到公众号',exact:true});
  await copy.waitFor();
  assert.equal(await page.locator('.status-message').filter({ hasText: /临时图床|ImgDrop/ }).count(), 0);
  assert.equal(await page.getByRole('switch').count(),0);
  assert.deepEqual(posts,[]);
  const base = await api('snapshot','GET');
  const baseline = await api('export','POST',{expectedRevision:base.revision});
  assert.ok(load(baseline.html,null,false)('img').toArray().every(node=>node.attribs.src.startsWith('data:image/png;')));
  assert.deepEqual(posts,[],'AI export cannot upload');
  assert.equal(attempts.length,0);
  const copyRequests = [];
  page.on('request', req => {
    if (req.url().startsWith(runtime.url+'/api/clipboard') || req.url()===runtime.url+'/api/export')
      copyRequests.push({ path:new URL(req.url()).pathname, body:req.postData() });
  });
  runtime.store.writeExport = async () => assert.fail('copy cannot invoke full export');
  await copy.click();
  await page.getByRole('progressbar',{name:'正在处理图片'}).waitFor();
  await page.screenshot({path:path.join(dir,'copy-progress.png')});
  assert.equal(await copy.isDisabled(),true);
  releaseInitial();
  const clipboard = async n => {
    await page.waitForFunction(count => window.clipboardReceipts.length === count, n);
    return page.evaluate(() => window.clipboardReceipts.at(-1));
  };
  const first = await clipboard(1);
  await page.getByRole('status').filter({hasText:'备用图床 1 张 · 1 张图未转存'}).waitFor();
  assert.equal(await page.getByRole('alert').count(),0);
  assert.deepEqual([...posts].sort(),[0,1]);
  assert.deepEqual(copyRequests.map(r=>r.path),['/api/clipboard','/api/clipboard/images','/api/clipboard/images']);
  for (const {body} of copyRequests.slice(1)) {
    assert.match(JSON.parse(body).id,/^[a-f0-9]{64}$/);
    assert.ok(body.length < 100);
  }
  let $ = load(first.html,null,false);
  const imgValues = () => $('img').toArray().map(node => [node.attribs.src,node.attribs['data-src'],node.attribs.alt]);
  assert.deepEqual(imgValues().slice(0,2),[[hosted(0),hosted(0),'第一张'],[hosted(0),hosted(0),'重复使用']]);
  const inlineJPEG='data:image/jpeg;base64,'+jpeg.toString('base64');
  const originalPNG=load(baseline.html,null,false)('img').eq(2).attr('src');
  assert.ok(inlineJPEG.length < originalPNG.length / 2);
  assert.equal(imgValues()[2][0],inlineJPEG);
  assert.equal(imgValues()[2][0],imgValues()[2][1]);
  assert.ok($('p').toArray().some(node=>$(node).text()==='图注保留'));
  assert.match($('code').text(),/data:image\/png;base64,YWJj/);
  assert.equal(first.text,baseline.text);
  assert.deepEqual(await api('snapshot','GET').then(s=>s.doc),base.doc);

  failInitial=false;
  await copy.click();
  const second=await clipboard(2);
  assert.deepEqual([...posts].sort(),[0,0,1,1]);
  $=load(second.html,null,false);
  assert.equal(imgValues()[2][0],hosted(1));
  assert.equal(imgValues()[2][0],imgValues()[2][1]);
  assert.equal(second.text,baseline.text);
  healthy=true;
  await copy.click();
  const primary=await clipboard(3);
  assert.equal(attempts.length,6,'all unique images must try primary again');
  assert.equal(posts.length,4,'healthy primary must not contact ImgDrop');
  $=load(primary.html,null,false);
  assert.ok(imgValues().every(([src,other])=>src===other && src.startsWith('https://img-upload.qisimiaoxiang.site/i/')));
  assert.equal(imgValues()[0][0],imgValues()[1][0]);
  assert.ok(imgValues()[2][0].endsWith('.jpg'));
  assert.equal(primary.text,baseline.text);
  healthy=false;

  await page.reload();
  await continueEditing(page);
  await copy.waitFor();
  failAll=true;
  await copy.click();
  const offline=await clipboard(1);
  assert.equal(offline.html,baseline.html.replaceAll(originalPNG,inlineJPEG));
  const stored=await runtime.store.readAsset(base.nodes.filter(n=>n.type==='image')[2].attrs.src.slice(6));
  assert.equal('data:image/png;base64,'+stored.toString('base64'),originalPNG);
  assert.equal(offline.text,baseline.text);
  assert.equal(posts.length,6);
  await page.getByRole('status').filter({hasText:'2 张图未转存'}).waitFor();
  assert.equal(await page.getByRole('alert').count(),0);
  failAll=false;

  await page.reload();
  await continueEditing(page);
  await copy.waitFor();
  holdRace=true;
  await copy.click();
  await page.getByRole('progressbar',{name:'正在处理图片'}).waitFor();
  const title=page.getByRole('textbox',{name:'文章标题',exact:true});
  await title.fill('复制期间更新项目');
  await page.getByRole('status').filter({hasText:'已保存'}).waitFor();
  releaseRace();
  await page.getByRole('alert').filter({hasText:'复制期间文章已变化'}).waitFor();
  assert.equal(await page.evaluate(()=>window.clipboardReceipts.length),0);
  assert.equal(await copy.isEnabled(),true);
  assert.deepEqual(errors,[]);
  console.log('通过：无图床开关、自建优先、ImgDrop 兜底、进度、去重、内联回退提示、重新复制刷新链接、版本冲突、原富文本导出');
} finally {
  globalThis.fetch=originalFetch;
  await browser?.close();
  await runtime?.close();
}
