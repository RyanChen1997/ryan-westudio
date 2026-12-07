import test from 'node:test';
import assert from 'node:assert/strict';
import { installDOM, snapshot } from './helpers.mjs';
import { templates } from '../modules/templates/registry.mjs';
import { mastheadProfiles } from '../modules/templates/mastheads.mjs';
import { parseMarkdown, semantics, toMarkdown } from '../modules/editor/core/markdown.mjs';
import { validateSourceMarkdown } from '../modules/editor/core/source-validation.mjs';
import { EditorSession } from '../modules/editor/core/session.mjs';
import { renderArticle } from '../modules/editor/render/article.mjs';
import { ProjectStore } from '../modules/editor/core/store.mjs';

const source = '原题\n\n副题\n\n带有[出处](https://example.org)的引言。\n\n导语。\n\n# 第一章';
const structured = source.replace('原题', ':::masthead\n原题').replace('带有', '> 带有').replace('引言。', '引言。\n:::');
test('all built-ins adapt the entire masthead, without reusing or consuming the chapter ornament', () => {
  assert.deepEqual(Object.keys(mastheadProfiles).sort(), templates.map(t => t.id).sort());
  assert.equal(validateSourceMarkdown(source, structured).passed, true);
  assert.equal(validateSourceMarkdown(source, structured.replace('引言。','引文。')).passed, false);
  assert.equal(validateSourceMarkdown(source, structured.replace('example.org','example.net')).passed, false);
  const variants = new Set();
  for (const {id} of templates) {
    const doc = parseMarkdown(structured, id);
    assert.deepEqual(semantics(parseMarkdown(toMarkdown(doc))), semantics(doc));
    const html = renderArticle(doc, ref => ref);
    variants.add(html.split('导语。')[0].split('引言。')[0]);
    assert.equal(html.match(/aria-level="1"/g)?.length, 1, id);
    assert.ok(html.indexOf('原题') < html.indexOf('引言。') && html.indexOf('导语。') < html.indexOf('第一章'));
    const chapter = h => h.slice(h.indexOf('role="heading"'),h.indexOf('第一章'));
    assert.equal(chapter(html), chapter(renderArticle(parseMarkdown('导语。\n\n# 第一章', id), ref => ref)), id);
  }
  assert.equal(variants.size, templates.length);
});

test('optional fields, literals and empty editing states roundtrip; ambiguous input never drops text', () => {
  for (const body of ['标题','标题\n\n副题','标题\n\n> 引文',':::empty\n\n> :::empty','\\:\\:\\:empty','**原题**\n\n> 原句  \n> ——作者']) {
    const doc = parseMarkdown(`:::masthead\n${body}\n:::`);
    assert.deepEqual(semantics(parseMarkdown(toMarkdown(doc))), semantics(doc));
  }
  for (const md of [':::masthead\n题','正文\n\n:::masthead\n题\n:::',':::masthead\n# 题\n:::',':::masthead\n题\n\n副\n\n多余\n:::',':::masthead\n![图](test.png)\n:::']) assert.throws(() => parseMarkdown(md));
  assert.equal(parseMarkdown('```\n:::masthead\n```').content[0].type, 'codeBlock');
});

test('explicit GUI/AI operations preserve IDs, source text, independent H1, template switches and transaction boundaries', t => {
  installDOM();
  const session = new EditorSession(snapshot(source, 'blue-swatches')); t.after(() => session.destroy());
  const run = (...operations) => session.execute({ expectedRevision: session.revision, operations });
  const orig = session.snapshot(), ids = orig.nodes.filter(n=>n.type==='paragraph').map(n=>n.id);
  const op = (index,role) => ({type:'mastheadRole', nodeId:ids[index], role});
  assert.throws(()=>run(op(0,'title'), op(2,'quote'))); assert.equal(session.revision, orig.revision);
  const next = run(op(0,'title'), op(1,'subtitle'), op(2,'quote'));
  assert.equal(next.doc.content[0].type,'masthead');
  assert.deepEqual(next.doc.content[0].content.map(n=>n.attrs.id), ids.slice(0,3));
  assert.deepEqual(semantics(next.doc), semantics(parseMarkdown(structured)));
  const changed = run({type:'template',templateId:'cinnabar-chapters'});
  assert.equal(next.markdown, changed.markdown); new ProjectStore('.').validate(changed);
  assert.throws(()=>session.execute({expectedRevision:orig.revision, operations:[op(0,'title')]}));
  const unwrapped = run({type:'mastheadRole',role:'unwrap',nodeId:next.doc.content[0].attrs.id});
  assert.equal(unwrapped.nodes.filter(n=>n.type==='heading')[0].text, '第一章');
  assert.equal(validateSourceMarkdown(source,unwrapped.markdown).passed,true);
  assert.equal(run({type:'undo'}).markdown, changed.markdown);
});
