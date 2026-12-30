import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { load } from 'cheerio';
import { renderAssetRef } from '../render/paiban-design.mjs';
import { mastheadProfiles } from '../../templates/mastheads.mjs';
import { renderArticle } from '../render/article.mjs';
import { getTemplate } from '../../templates/registry.mjs';
import { readDesignAsset } from '../../templates/assets.mjs';
export const butterflyPNG = new Resvg(await fs.readFile(fileURLToPath(new URL('./assets/butterfly.svg', import.meta.url)))).render().asPng();
function articleImageReaders(snapshot, store) {
  const readers = new Map([['builtin:butterfly', () => butterflyPNG]]);
  const refs = new Set();
  const walk = node => { if (node.type === 'image') refs.add(node.attrs.src); node.content?.forEach(walk); };
  walk(snapshot.doc);
  for (const ref of refs) {
    if (!ref.startsWith('asset:')) throw new Error('图片存在性：请先导入本地图片，不会自动抓取外链');
    readers.set(ref, () => store.readAsset(ref.slice(6)));
  }
  const template = getTemplate(snapshot.doc.attrs.templateId);
  const roles = Object.keys(template.provenance?.assets || {});
  if (snapshot.doc.content[0]?.type === 'masthead' && mastheadProfiles[template.id]) roles.push('masthead');
  const { themeId } = snapshot.doc.attrs;
  for (const role of roles) {
    readers.set(renderAssetRef(template.id, role, themeId), () => readDesignAsset(template.id, role, themeId));
  }
  return readers;
}
export async function articleImages(snapshot, store) {
  const images = new Map();
  for (const [ref, read] of articleImageReaders(snapshot, store)) images.set(ref, await read());
  return images;
}

// Match visible text (including captions, tables and breaks) without parsing embedded image bytes.
function articleText(doc, refs) {
  const html = renderArticle(doc, ref => { refs?.add(ref); return ''; });
  const plain = load(html, null, false);
  plain('[data-decorative]').remove();
  plain('br').replaceWith('\n');
  plain('td,th').not(':last-child').append('\t');
  plain('p,h1,h2,h3,h4,pre,section,tr').append('\n');
  return plain.root().text().replace(/\n{3,}/g, '\n\n').trim();
}

export async function prepareClipboard(snapshot, store) {
  const refs = new Set();
  const text = articleText(snapshot.doc, refs);
  const available = articleImageReaders(snapshot, store);
  const readers = new Map(), images = [];
  for (const ref of refs) {
    const read = available.get(ref);
    if (!read) throw new Error(`图片存在性：资源不存在 ${ref}`);
    // The save immediately before copy verified the content hashes of project files.
    const id = ref.startsWith('asset:') ? ref.slice(6) : createHash('sha256').update(await read()).digest('hex');
    readers.set(id, read);
    images.push({ ref, id });
  }
  return { readers, output: { revision: snapshot.revision, text, images } };
}

export async function exportArticle(snapshot, store) {
  const images = await articleImages(snapshot, store);
  const html = renderArticle(snapshot.doc, ref => {
    if (!images.has(ref)) throw new Error(`图片存在性：资源不存在 ${ref}`);
    const bytes = images.get(ref);
    return `data:image/png;base64,${bytes.toString('base64')}`;
  });
  // Export the accepted current state. Initial source fidelity is not rerun on user edits.
  await store.writeExport({ revision: snapshot.revision, html, markdown: snapshot.markdown });
  return { revision: snapshot.revision, html, text: articleText(snapshot.doc) };
}
