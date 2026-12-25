const rasterData = /^data:image\/(?:png|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
const pngBackground = /url\(\s*["']?(data:image\/png;base64,[A-Za-z0-9+/]+={0,2})["']?\s*\)/g;
// A URL is only reused within a single copy. The primary host expires it after 120 s.

async function uploadRaster(uri, signal, upload) {
  const binary = atob(uri.slice(uri.indexOf(',') + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  signal.throwIfAborted();
  return upload(new Blob([bytes], { type: uri.slice(5, uri.indexOf(';')) }), signal);
}

export async function hostClipboardImages(output, { signal, verify, upload, onProgress }) {
  const template = document.createElement('template');
  template.innerHTML = output.html;
  const attributes = [];
  const images = new Set();
  for (const el of template.content.querySelectorAll('img[src],img[data-src],[style]')) {
    for (const name of el.matches('img') ? ['src', 'data-src', 'style'] : ['style']) {
      const value = el.getAttribute(name);
      if (!value) continue;
      const refs = name === 'style'
        ? [...value.matchAll(pngBackground)].map(match => match[1])
        : (rasterData.test(value) ? [value] : []);
      if (!refs.length) continue;
      refs.forEach(ref => images.add(ref));
      attributes.push({ el, name, value });
    }
  }
  const queue = [...images], total = queue.length;
  if (!total) return output;

  const links = new Map();
  let done = 0, next = 0;
  onProgress({ done, total });
  async function worker() {
    while (next < total) {
      signal.throwIfAborted();
      verify();
      const uri = queue[next++];
      try { links.set(uri, await uploadRaster(uri, signal, upload)); }
      catch { signal.throwIfAborted(); } // Retain inline data and report it to the user.
      verify();
      onProgress({ done: ++done, total });
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, total) }, worker));
  verify();
  // Do not paste dead links when a slow batch outlasts the first upload.
  const safeUntil = Date.now() + 20_000;
  for (const [uri, link] of links) {
    if (!Number.isFinite(link.expiresAt) || link.expiresAt < safeUntil) links.delete(uri);
  }
  const backup = [...links.values()].filter(link => link.provider === 'imgdrop').length;
  const imagesHosted = { total, backup, inline: total - links.size };
  for (const { el, name, value } of attributes) {
    const replaced = name === 'style'
      ? value.replace(pngBackground, (match, uri) => links.has(uri) ? `url(${links.get(uri).url})` : match)
      : (links.get(value)?.url ?? value);
    if (replaced !== value) el.setAttribute(name, replaced);
  }
  return { ...output, html: links.size ? template.innerHTML : output.html, imagesHosted };
}
