import { renderArticle } from '../render/article.mjs';
import { liveImage } from '../render/paiban-design.mjs';

// Fetch bytes into the browser only for images that cannot use a fresh link.
async function inlineImage(ref, signal) {
  const url = new URL(liveImage(ref), location.origin);
  url.searchParams.set('clipboard', '1');
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('无法读取本地图片，请检查图片后重试');
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function hostClipboardImages({ doc, revision, text, images },
  { signal, verify, upload, onProgress, inline = inlineImage }) {
  const ids = new Map(images.map(({ ref, id }) => [ref, id]));
  const unique = new Map(images.map(({ ref, id }) => [id, ref]));
  const links = new Map(), sources = new Map();
  const queue = [...unique.keys()], total = queue.length;
  let done = 0, next = 0;
  if (total) onProgress({ done, total });
  async function worker() {
    while (next < total) {
      signal.throwIfAborted();
      verify();
      const id = queue[next++];
      const link = await upload(id, signal);
      verify();
      if (link) links.set(id, link);
      else sources.set(id, await inline(unique.get(id), signal));
      onProgress({ done: ++done, total });
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, total) }, worker));
  // Recheck the earliest links after slow uploads and any local fallbacks.
  while (links.size) {
    const safeUntil = Date.now() + 20_000;
    const stale = [...links].filter(([, link]) => !Number.isFinite(link.expiresAt) || link.expiresAt < safeUntil);
    if (!stale.length) break;
    for (const [id] of stale) {
      signal.throwIfAborted();
      verify();
      links.delete(id);
      sources.set(id, await inline(unique.get(id), signal));
    }
  }
  signal.throwIfAborted();
  verify();
  const html = renderArticle(doc, ref => {
    const id = ids.get(ref), src = links.get(id)?.url ?? sources.get(id);
    if (!src) throw new Error('图片与当前排版不一致，请重新复制');
    return src;
  });
  const backup = [...links.values()].filter(link => link.provider === 'imgdrop').length;
  return { revision, text, html, imagesHosted: { total, backup, inline: sources.size } };
}
