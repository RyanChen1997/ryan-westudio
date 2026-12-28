import { continueEditing } from './promotion.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { createEditorServer } from '../modules/editor/tools/server.mjs';
import { templates } from '../modules/templates/registry.mjs';

const project = await fs.mkdtemp(path.join(os.tmpdir(), 'masthead-browser-'));
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const source = '**一段比较长的篇首文章题目，让窄屏读者也能看到完整的文字**\n\n副题\n\n引言\n\n导语\n\n# 第一章';
let runtime, browser;
try {
  runtime = await createEditorServer({ project, port: 0, markdown: source });
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || await fs.access(chrome).then(() => chrome, () => undefined) });
  const context = await browser.newContext({ permissions: ['clipboard-read','clipboard-write'], viewport:{width:390,height:844} });
  const page = await context.newPage(), copy = await context.newPage(), errors = [];
  await context.route('**/api/clipboard/images', route => route.fulfill({status:503}));
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${runtime.url}/#token=${runtime.token}`); await page.locator('.tiptap').waitFor();
  await continueEditing(page);
  const req = async (route, body) => {
    const r = await fetch(`${runtime.url}/api/tools/${route}`, { method:body ? 'POST' : 'GET', headers:{Authorization:`Bearer ${runtime.token}`,'Content-Type':'application/json'},body: JSON.stringify(body) });
    assert.equal(r.status,200, await r.clone().text()); return r.json();
  };
  let snap = await req('snapshot');
  const [first, sub, quote] = snap.nodes.filter(n=>n.type==='paragraph');
  await page.locator(`[data-node-id="${first.id}"]`).click(); await page.keyboard.press('Alt+Shift+Enter');
  await page.getByRole('menuitem',{name:'设为正文大标题'}).click();
  const mast = page.locator('.tiptap [data-article-node="masthead"]'); await mast.waitFor();
  snap = await req('snapshot');
  snap = await req('operations',{expectedRevision:snap.revision, operations:[{type:'mastheadRole',nodeId:sub.id,role:'subtitle'},{type:'mastheadRole',nodeId:quote.id,role:'quote'}]});
  const subtitleField = page.locator(`[data-node-id="${sub.id}"]`);
  await subtitleField.click();
  await subtitleField.evaluate(el => { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); getSelection().removeAllRanges(); getSelection().addRange(r); });
  await page.keyboard.insertText('新');
  await page.getByText(/已保存 · Markdown 已同步/).waitFor(); await page.reload(); await mast.waitFor();
  await continueEditing(page);
  assert.equal(await mast.locator('p').nth(1).textContent(),'副题新');
  const properties = el => [...el.querySelectorAll('section,img,p')].map(p => { const s = getComputedStyle(p), r = p.getBoundingClientRect(); return [p.textContent,s.color, p.querySelector('strong') && getComputedStyle(p.querySelector('strong')).color,s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.textAlign,Math.round(r.width), Math.round(r.height)]; });
  snap = await req('snapshot');
  for (const {id} of templates) {
    snap = await req('operations',{expectedRevision:snap.revision, operations:[{type:'template',templateId:id}]});
    assert.equal(snap.nodes.filter(n=>n.type==='heading').length,1);
    const {html} = await req('export',{expectedRevision:snap.revision});
    const width = await mast.evaluate(el => el.getBoundingClientRect().width);
    await copy.setContent(`<meta charset="UTF-8"><body style="margin:0;width:${width}px">${html}</body>`);
    assert.deepEqual(await mast.evaluate(properties), await copy.locator('body > section > section').first().evaluate(properties),id);
    assert.ok(await mast.evaluate(el=>el.scrollWidth<=el.clientWidth+1),id);
    const [title, subtitle, quote] = await mast.locator('p').evaluateAll(parts => parts.map(p => {
      const s = getComputedStyle(p); return { align:s.textAlign, size:parseFloat(s.fontSize), topGap:parseFloat(s.marginTop) };
    }));
    assert.equal(title.align,id === 'blue-sequence' ? 'left' : 'center',id);
    assert.equal(subtitle.align,title.align,id);
    assert.ok(title.size >= 32 && title.size >= 2 * subtitle.size,id);
    assert.ok(quote.align === 'left' && quote.topGap >= 28,id);
    const lead = page.locator('.tiptap [data-article-node="paragraph"]').filter({hasText:'导语'});
    const chapter = page.locator('.tiptap [data-article-node="heading"]').first();
    const bottom = async el => el.evaluate(n=>n.getBoundingClientRect().bottom);
    const top = async el => el.evaluate(n=>n.getBoundingClientRect().top);
    assert.ok(await bottom(mast) <= await top(lead) + 1 && await bottom(lead) <= await top(chapter) + 1,id);
  }
  // Check typesetting (not hard-coded line breaks) on the live comparison title.
  const title = '六点半，巷口多开了一扇门';
  const rows = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), lines = new Map();
    while (walker.nextNode()) {
      const text = walker.currentNode;
      for (let i = 0; i < text.length; i++) {
        const range = document.createRange(); range.setStart(text,i); range.setEnd(text,i+1);
        const y = Math.round(range.getBoundingClientRect().top);
        lines.set(y,(lines.get(y) || '') + text.data[i]);
      }
    }
    return [...lines.values()];
  };
  for (const id of ['cinnabar-chapters','blue-sequence']) {
    const operations = [{type:'template',templateId:id}];
    if (id === 'cinnabar-chapters') operations.push({type:'replaceText',nodeId:first.id,text:title});
    snap = await req('operations',{expectedRevision:snap.revision,operations});
    const titleEl = mast.locator('p').first(), style = await titleEl.evaluate(el=>getComputedStyle(el).fontSize);
    assert.ok(parseFloat(style)>=32,id); assert.ok(snap.markdown.includes(title));
    const {html} = await req('export',{expectedRevision:snap.revision});
    const w = await mast.evaluate(el=>el.getBoundingClientRect().width);
    await copy.setContent(`<body style="margin:0;width:${w}px">${html}</body>`);
    const lines = await titleEl.evaluate(rows);
    assert.deepEqual(lines,await copy.locator('p').first().evaluate(rows), id);
    assert.equal(lines[0], '六点半，',id); assert.equal(lines.join(''),title);
    assert.ok(await mast.locator('p').nth(2).evaluate(el=>parseFloat(getComputedStyle(el).marginTop)>=28));
  }
  await page.getByRole('button',{name:'复制到公众号',exact:true}).click(); await page.getByText(/已复制 r/).waitFor();
  await page.bringToFront();
  const clipboard = await page.evaluate(async()=> (await (await navigator.clipboard.read())[0].getType('text/html')).text());
  assert.ok(clipboard.includes('副题新') && clipboard.includes('引言')); assert.deepEqual(errors,[]);
  console.log(`PASS masthead: GUI conversion, typing, save/refresh, AI on same page, ${templates.length} live/export mobile layouts and clipboard`);
} finally { await browser?.close(); await runtime?.close(); await fs.rm(project,{recursive:true,force:true}); }
