import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { getTemplate } from './registry.mjs';
import sharp from 'sharp';
import { mastheadProfiles } from './mastheads.mjs';
import { mastheadPNG } from './masthead-art.mjs';
import { pigmentMapper, validateColorTheme } from './color-themes.mjs';

// Only immutable built-in artwork is eligible. Validate IDs before caching or
// rendering and verify every original PNG before deriving its tinted version.
const variants = new Map();
function remember(key, bytes) {
  if (variants.size >= 48) variants.delete(variants.keys().next().value);
  variants.set(key, bytes);
  return bytes;
}

export async function readDesignAsset(templateId, role, themeId = null) {
  const { provenance } = getTemplate(templateId);
  validateColorTheme(templateId,themeId);
  const key = JSON.stringify([templateId, role, themeId]);
  if (role === 'masthead' && Object.hasOwn(mastheadProfiles, templateId)) {
    return variants.get(key) ?? remember(key,mastheadPNG(templateId, themeId));
  }
  const resource = provenance && Object.hasOwn(provenance.assets, role) && provenance.assets[role];
  if (!resource) throw Object.assign(new Error('模板装饰资源不存在'), { status: 404 });
  const file = new URL(`./presets/${templateId}/${resource.path}`, import.meta.url);
  const bytes = await readPNG(file, resource.hash, `${templateId}/${role}`);
  if (!themeId) return bytes;
  if (variants.has(key)) return variants.get(key);
  const map = pigmentMapper(templateId, themeId);
  const { data, info } = await sharp(bytes).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject:true });
  for (let i=0; i<data.length; i+=4) {
    if (data[i+3] === 0) continue;
    const [r,g,b] = map(data[i],data[i+1],data[i+2]);
    data[i] = r; data[i+1] = g; data[i+2] = b;
  }
  return remember(key,await sharp(data,{raw:info}).png().toBuffer());
}

export async function readPNG(file, expectedHash, label) {
  const bytes = await readFile(file);
  const hash = `sha256-${createHash('sha256').update(bytes).digest('hex')}`;
  if (hash !== expectedHash || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error(`模板装饰 PNG 损坏: ${label}`);
  return bytes;
}