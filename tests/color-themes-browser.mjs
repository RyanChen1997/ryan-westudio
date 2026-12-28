import { continueEditing } from './promotion.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { createEditorServer } from '../modules/editor/tools/server.mjs';
import { templates } from '../modules/templates/registry.mjs';
import { colorThemes } from '../modules/templates/color-themes.mjs';
import { renderArticle } from '../modules/editor/render/article.mjs';
import { parseMarkdown } from '../modules/editor/core/markdown.mjs';

const project = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-theme-browser-'));
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const markdown = ':::masthead\n城市里的慢时光\n\n街巷观察 · 第六辑\n:::\n\n# 第一章\n\n*雨后* 的街巷。\n\n> 一段引言。';
let runtime, browser;
try {
  runtime = await createEditorServer({project,port:0,markdown,templateId:'blue-sequence'});
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH || await fs.access(chrome).then(()=>chrome,()=>undefined)});
  const page = await browser.newPage({viewport:{width:1350,height:900},hasTouch:true});
  await page.route('**/api/clipboard/images', route => route.fulfill({status:503}));
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  // Reloading may revalidate a cached template PNG. Check the decoded image too.
  page.on('response',r=>{
    if (r.url().includes('/api/design-assets/') && !r.ok() && r.status() !== 304) errors.push([r.status(),r.url()]);
  });
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    write:async items=>{window.copied = await (await items[0].getType('text/html')).text();}
  }}));
  const req = async (route, body) => {
    const r = await fetch(runtime.url+'/api/tools/'+route,{method:body?'POST':'GET',
      headers:{Authorization:'Bearer '+runtime.token,'Content-Type':'application/json'}, body:JSON.stringify(body)});
    assert.ok(r.ok,await r.clone().text()); return r.json();
  };
  const operate = async (...operations) => req('operations',{expectedRevision:(await req('snapshot')).revision,operations});
  const button = name => page.getByRole('button',{name,exact:true});
  const tab = name => page.getByRole('tab',{name,exact:true});
  const settings = tab('样式调整');
  const gallery = tab('模板选择');
  const picker = page.getByRole('tabpanel',{name:'样式调整'}).getByRole('group',{name:'主题色'});
  const active = picker.locator('.theme-choice[aria-pressed="true"]');
  const mast = page.locator('.tiptap [data-article-node="masthead"]');
  const image = mast.locator('img');
  await page.goto(runtime.url+'/#token='+runtime.token);
  await continueEditing(page);
  await image.waitFor();
  const start = await req('snapshot');
  assert.equal(await page.locator('.theme-picker').count(),0);
  await settings.click();
  assert.equal(await picker.getByRole('button').count(),5);
  assert.ok(await button('页边距增大').isVisible());
  assert.equal(await active.textContent(),'原色');
  await button('主题色 · 松青').press('Enter');
  await page.locator('.theme-choice[aria-pressed="true"]').filter({hasText:'松青'}).waitFor();
  const pine = await req('snapshot');
  assert.equal(pine.doc.attrs.themeId,'pine');
  assert.equal(pine.markdown,start.markdown);
  assert.ok((await image.getAttribute('src')).endsWith('/masthead.png?theme=pine'));
  assert.equal(await mast.locator('p').first().evaluate(p=>getComputedStyle(p).color),'rgb(12, 57, 50)');
  await gallery.click();
  assert.equal(await page.locator('.theme-picker').count(),0);
  assert.ok((await page.locator('.template-card[data-selected=true] iframe').getAttribute('srcdoc')).includes('masthead.png?theme=pine'));
  await settings.click();
  assert.equal(await active.textContent(),'松青');
  assert.equal((await req('snapshot')).revision,pine.revision);
  await button('撤销').click();
  assert.equal(await active.textContent(),'原色');
  await button('重做').click();
  assert.equal(await active.textContent(),'松青');
  await req('save',{expectedRevision:(await req('snapshot')).revision});
  await page.reload(); await image.waitFor();
  await continueEditing(page);
  await image.evaluate(img=>img.decode());
  await settings.click();
  assert.equal(await active.textContent(),'松青');
  await button('夜间模式').click();
  await page.getByLabel('夜间阅读显示').locator('img[src*="theme=pine"]').waitFor();
  await button('白天模式').click();
  await page.setViewportSize({width:360,height:844});
  await gallery.tap(); await settings.tap();
  assert.equal(await active.textContent(),'松青');
  await button('主题色 · 朱砂').tap();
  assert.equal(await active.textContent(),'朱砂');
  assert.ok(await page.locator('.theme-picker').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.setViewportSize({width:320,height:800});
  await button('主题色 · 橙黄').tap();
  assert.equal(await active.textContent(),'橙黄');
  const orange = await req('snapshot');
  assert.equal(orange.doc.attrs.themeId,'orange');
  assert.equal(orange.markdown,start.markdown);
  assert.ok(await page.locator('.theme-picker').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.ok(await page.locator('.theme-choice').evaluateAll(buttons=>buttons.every(b=>b.getBoundingClientRect().width>=44)));
  await req('save',{expectedRevision:orange.revision});
  await page.reload(); await image.waitFor();
  await continueEditing(page);
  await image.evaluate(img=>img.decode());
  await settings.click();
  assert.equal(await active.textContent(),'橙黄');
  assert.ok((await image.getAttribute('src')).endsWith('/masthead.png?theme=orange'));
  const snap = await operate({type:'template',templateId:'pine-orange-poster'},{type:'colorTheme',themeId:'blue'});
  assert.equal(await active.textContent(),'钴蓝');
  await image.evaluate(img=>img.decode());
  const {html} = await req('export',{expectedRevision:snap.revision});
  const live = await image.evaluate(async img=>{
    const blob = await (await fetch(img.src)).blob();
    return await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);});
  });
  assert.ok(html.includes(live));
  await button('复制到公众号').click();
  await page.waitForFunction(()=>!!window.copied);
  assert.ok((await page.evaluate(()=>window.copied)).includes(live));
  await operate({type:'template',templateId:'blue-sequence'});
  assert.equal(await active.textContent(),'原色');
  assert.deepEqual(errors,[]);

  // Check all palettes with an unbroken title at the narrowest phone width.
  const compact = await browser.newPage({viewport:{width:250,height:500}});
  const blocks = [];
  for (const {id} of templates) {
    const doc = parseMarkdown(':::masthead\n'+ 'ABC中文'.repeat(9)+'\n:::',id);
    for (const {id:themeId} of colorThemes(id)) {
      doc.attrs.themeId = themeId;
      blocks.push('<main data-variant="'+id+'/'+themeId+'">'+renderArticle(doc,()=>live)+'</main>');
    }
  }
  await compact.setContent('<body style="margin:0">'+blocks.join('')+'</body>');
  const overflows = await compact.locator('main').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.dataset.variant));
  assert.deepEqual(overflows,[]);
  console.log(`PASS theme picker: adjustments tab only, gallery parity, keyboard, touch, undo/redo, save, reload, night, themed PNG parity, copy and ${blocks.length} narrow layouts`);
} finally {
  await browser?.close(); await runtime?.close(); await fs.rm(project,{recursive:true,force:true});
}
