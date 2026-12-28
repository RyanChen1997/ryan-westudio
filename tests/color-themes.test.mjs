import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import { installDOM, snapshot } from './helpers.mjs';
import { EditorSession } from '../modules/editor/core/session.mjs';
import { ProjectStore } from '../modules/editor/core/store.mjs';
import { exportArticle } from '../modules/editor/export/index.mjs';
import { renderArticle } from '../modules/editor/render/article.mjs';
import { liveImage } from '../modules/editor/render/paiban-design.mjs';
import { templates } from '../modules/templates/registry.mjs';
import { colorThemes, themedTemplate, validateColorTheme } from '../modules/templates/color-themes.mjs';
import { readDesignAsset } from '../modules/templates/assets.mjs';
import { mastheadDesign } from '../modules/templates/masthead-design.mjs';
import { inspectExportContract } from './export-contract.mjs';

const md = ':::masthead\n原题\n\n副题\n\n> 开篇引言。\n:::\n\n# 起点\n\n带有 *强调* 的正文。\n\n## 过程\n\n> 文字引用。\n\n---';
const theme = themeId => ({type:'colorTheme',themeId});

test('all built-ins offer five distinct palettes with a live and an exportable illustrated masthead', async () => {
  const designs = new Set();
  for (const template of templates) {
    const {id} = template, original = JSON.stringify(template);
    const sample = snapshot(md,id);
    const options = colorThemes(id), art = new Set(), styles = new Set();
    assert.equal(options.length,5,id);
    assert.equal(options[0].id,null);
    if (id === 'grass-vinyl') {
      assert.deepEqual(options.map(t => [t.id, t.name]), [
        [null,'青野'], ['lagoon','潮汐'], ['rose','暮樱'], ['amber','落日'], ['haze','暮霭'],
      ]);
    } else {
      assert.equal(options.at(-1).id,'orange',id);
      assert.equal(options.at(-1).name,'橙黄',id);
    }
    assert.equal(new Set(options.map(p => p.main)).size,5,id);
    assert.equal(themedTemplate(template,null), template);
    for (const {id:themeId} of options) {
      sample.doc.attrs.themeId = themeId;
      const design = mastheadDesign(id,themeId);
      designs.add(design.art);
      const preview = renderArticle(sample.doc, liveImage);
      assert.ok(preview.includes('/api/design-assets/'+id+'/masthead.png'+(themeId ? '?theme='+themeId : '')));
      const bytes = await readDesignAsset(id,'masthead',themeId);
      const {width,height,format} = await sharp(bytes).metadata();
      assert.deepEqual([width,height,format],[780,design.height,'png']);
      art.add(bytes.toString('base64'));
      styles.add(JSON.stringify(themedTemplate(template,themeId).tokens));
      const {html,text} = await exportArticle(sample,{writeExport:async()=>{}});
      assert.ok(html.includes(bytes.toString('base64')),id);
      assert.ok(!html.includes('/api/design-assets/'));
      assert.equal(text.split('原题').length,2);
      const report = inspectExportContract(sample,html);
      assert.ok(report.passed,id+'/'+themeId+' '+report.errors.join(','));
    }
    assert.equal(art.size,5,id);
    assert.equal(styles.size,5,id);
    assert.equal(JSON.stringify(template),original,id);
    const plain = snapshot('# 普通文章',id);
    plain.doc.attrs.themeId = options[1].id;
    assert.doesNotMatch(renderArticle(plain.doc,liveImage),/masthead\.png/);
  }
  assert.equal(designs.size,18);
});

test('color is one undoable transaction preserving document content, user overrides, images and save/CAS', async t => {
  installDOM();
  const dir = await fs.mkdtemp(path.join(os.tmpdir(),'studio-colors-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const store = new ProjectStore(dir);
  const markdown = '---\ntitle: 本地检查\n---\n\n'+md+'\n\n![原图](article-sample.png)';
  const initial = await store.open({markdown,sourceMarkdown:markdown,templateId:'blue-sequence',assetDirs:['fixtures']});
  // Projects predating color themes omit the attribute entirely.
  delete initial.doc.attrs.themeId;
  store.validate(initial);
  const session = new EditorSession(initial); t.after(()=>session.destroy());
  const run = (...operations) => session.execute({expectedRevision:session.revision,operations});
  const node = type => session.snapshot().nodes.find(n=>n.type===type).id;
  assert.equal(session.snapshot().doc.attrs.themeId,null);
  const before = run({type:'pageMargin',value:22}, {type:'style',nodeId:node('heading'),style:{color:'#123456'}},
    {type:'resizeImage',nodeId:node('image'),scale:60});
  for (const invalid of ['unknown','blue','__proto__',123,{},false,undefined]) {
    assert.throws(()=>run({type:'title',text:'错误'},theme(invalid)),/主题色/);
    assert.equal(session.revision,before.revision);
    assert.deepEqual(session.snapshot().doc,before.doc);
  }
  const changed = run(theme('pine'));
  assert.equal(changed.markdown,initial.markdown);
  assert.deepEqual(changed.doc,{...before.doc,attrs:{...before.doc.attrs,themeId:'pine'}});
  assert.equal(changed.revision,before.revision+1);
  assert.deepEqual(run({type:'undo'}).doc,before.doc);
  assert.deepEqual(run({type:'redo'}).doc,changed.doc);
  assert.equal(run(theme(null)).doc.attrs.themeId,null);
  const persisted = run(theme('pine'));
  await store.save(persisted,initial.revision);
  await assert.rejects(store.save(changed,initial.revision),/冲突/);
  const reopened = await new ProjectStore(dir).open();
  assert.deepEqual(reopened.doc,persisted.doc);
  assert.deepEqual(reopened.sourceValidation,initial.sourceValidation);
  const {html} = await exportArticle(reopened,store);
  assert.ok(html.includes('#123456') && html.includes('#087260'));
  const bytes = await store.readAsset(Object.keys(reopened.assets)[0]);
  assert.ok(html.includes(bytes.toString('base64')));
  const switched = run({type:'template',templateId:'ink-chapter'});
  assert.equal(switched.doc.attrs.themeId,null);
  assert.deepEqual(run({type:'undo'}).doc,persisted.doc);
  reopened.doc.attrs.themeId = 'invalid';
  assert.throws(()=>store.validate(reopened),/主题色/);
});

test('only valid variants can tint registered ornaments, leaving alpha and original bytes intact', async () => {
  const a = await readDesignAsset('pine-orange-poster','canopy');
  const b = await readDesignAsset('pine-orange-poster','canopy','blue');
  assert.notDeepEqual(a,b);
  const alpha = bytes => sharp(bytes).extractChannel('alpha').raw().toBuffer();
  assert.deepEqual(await alpha(a),await alpha(b));
  assert.deepEqual(a,await readDesignAsset('pine-orange-poster','canopy'));
  await assert.rejects(readDesignAsset('pine-orange-poster','canopy','red'),/主题色/);
  assert.deepEqual(colorThemes('unknown'),[]);
  assert.throws(()=>validateColorTheme('unknown','blue'),/主题色/);
});
