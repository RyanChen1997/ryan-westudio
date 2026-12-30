import sharp from 'sharp';

const primaryOrigin = 'https://img-upload.qisimiaoxiang.site';
const endpoint = 'https://imgdrop.dev/api/img/upload';
const blobImageHost = /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/i;
const uploadFileLimit = 4_400_000;
export const clipboardImageLimit = 12 * 1024 * 1024;

const imageFile = (bytes, ext) => ({
  bytes, mime: ext === 'jpg' ? 'image/jpeg' : 'image/' + ext, filename: 'image.' + ext,
});

// Keep project bytes unchanged. Require a 20% saving unless the PNG exceeds the host limit.
// Small icons, transparent artwork and GIF frames must survive copy intact.
export async function prepareClipboardImage(input, gif = false, photo = true) {
  if (gif) return imageFile(input, 'gif');
  const original = imageFile(input, 'png');
  if (!photo || input.length < 32 * 1024) return original;
  try {
    const image = sharp(input, { limitInputPixels: 40_000_000 });
    const { hasAlpha } = await image.metadata();
    if (hasAlpha && !(await image.stats()).isOpaque) return original;
    const jpeg = await image.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    if (jpeg.length < input.length && (jpeg.length <= input.length * 0.8 || input.length > clipboardImageLimit)) {
      return imageFile(jpeg, 'jpg');
    }
  } catch {
    // Optimizing a verified project image is optional. Keep the original on encoder failure.
  }
  return original;
}

// The backup host has a smaller limit. If needed, encode from the original, never from JPEG.
async function prepareBackup(file, input) {
  if (file.bytes.length <= uploadFileLimit) return file;
  if (file.mime === 'image/gif') throw new Error('动图超出图床限制');
  const image = sharp(input, { limitInputPixels: 40_000_000 });
  if (file.mime === 'image/png') {
    const lossless = await image.clone().png({ compressionLevel: 9 }).toBuffer();
    if (lossless.length <= uploadFileLimit) return imageFile(lossless, 'png');
    for (const colours of [256, 128]) {
      const bytes = await image.clone().png({ palette: true, colours }).toBuffer();
      if (bytes.length <= uploadFileLimit) return imageFile(bytes, 'png');
    }
  } else {
    for (const quality of [75, 65]) {
      const bytes = await image.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
      if (bytes.length <= uploadFileLimit) return imageFile(bytes, 'jpg');
    }
  }
  throw new Error('图片压缩后仍超出 ImgDrop 上传限制');
}

async function uploadPrimary({ bytes, mime, filename }, signal) {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: mime }), filename);
  const response = await fetch(primaryOrigin + '/api/img/upload', {
    method: 'POST', body: form, redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
  });
  if (!response.ok) throw new Error('自建图床 HTTP ' + response.status);
  const data = await response.json();
  const url = new URL(data.url);
  const match = /^\/i\/ws-(\d{13})-[a-f0-9]{32}\.(png|jpg|gif)$/.exec(url.pathname);
  const expiresAt = Date.parse(data.expiresAt);
  const now = Date.now();
  // Accept both host versions during rollout, with 10 seconds of clock skew.
  const ttl = data.ttlSeconds;
  if (data.url !== primaryOrigin + url.pathname || !match || filename !== 'image.' + match[2] ||
      data.mime !== mime || data.bytes !== bytes.length || (ttl !== 240 && ttl !== 120) ||
      expiresAt !== Number(match[1]) || expiresAt < now + 30_000 || expiresAt > now + ttl * 1000 + 10_000) {
    throw new Error('自建图床返回的链接或有效期不正确');
  }
  return { url: data.url, expiresAt, provider: 'primary' };
}

async function uploadImgDrop({ bytes, mime: uploadType, filename }, signal) {
  const gif = uploadType === 'image/gif';
  signal.throwIfAborted();
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: uploadType }), filename);
  form.append('expiry', '1d');
  const response = await fetch(endpoint, {
    method: 'POST', body: form, redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(75_000)]),
  });
  if (!response.ok) throw new Error(`ImgDrop HTTP ${response.status}`);
  const { url: rawUrl, expiresAt: expiration, mime } = await response.json();
  const url = new URL(rawUrl);
  const expiresAt = Date.parse(expiration);
  const now = Date.now();
  const validImage = gif ? mime === 'image/gif' && /\.gif$/i.test(url.pathname) : (mime === 'image/png' && /\.png$/i.test(url.pathname))
    || (mime === 'image/jpeg' && /\.jpe?g$/i.test(url.pathname));
  if (url.protocol !== 'https:' || !blobImageHost.test(url.hostname) || url.port ||
    url.username || url.password || url.search || url.hash || !validImage ||
    !/^\/i\/[A-Za-z0-9_-]+\.(png|jpe?g|gif)$/i.test(url.pathname) ||
    !Number.isFinite(expiresAt) || expiresAt <= now || expiresAt > now + 24 * 60 * 60 * 1000 + 60_000) {
    throw new Error('ImgDrop 未返回有效的 24 小时图片直链');
  }
  return { url: url.href, expiresAt, provider: 'imgdrop' };
}

export async function uploadClipboardImage(input, signal, gif = false, { photo = true, verify = () => {} } = {}) {
  signal.throwIfAborted();
  const file = await prepareClipboardImage(input, gif, photo);
  if (file.bytes.length > clipboardImageLimit) throw new Error('单张图片超过 12 MiB');
  signal.throwIfAborted();
  verify();
  try {
    return await uploadPrimary(file, signal);
  } catch {
    // Cancellation or an edit must not cause another provider to receive the image.
    signal.throwIfAborted();
    verify();
    const backup = await prepareBackup(file, input);
    signal.throwIfAborted();
    verify();
    return uploadImgDrop(backup, signal);
  }
}
