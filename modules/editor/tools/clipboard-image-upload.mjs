import { prepareTransferImage } from '../export/transfer-image.mjs';

const primaryOrigin = 'https://img-upload.qisimiaoxiang.site';
const endpoint = 'https://imgdrop.dev/api/img/upload';
const blobImageHost = /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/i;
const uploadFileLimit = 4_400_000;
export const clipboardImageLimit = 12 * 1024 * 1024;

async function uploadPrimary({ bytes, mime, ext }, signal) {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: mime }), `image.${ext}`);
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
  if (data.url !== primaryOrigin + url.pathname || !match || match[2] !== ext ||
      data.mime !== mime || data.bytes !== bytes.length || (ttl !== 240 && ttl !== 120) ||
      expiresAt !== Number(match[1]) || expiresAt < now + 30_000 || expiresAt > now + ttl * 1000 + 10_000) {
    throw new Error('自建图床返回的链接或有效期不正确');
  }
  return { url: data.url, expiresAt, provider: 'primary' };
}

async function uploadImgDrop({ bytes, mime: uploadType, ext }, signal) {
  const gif = uploadType === 'image/gif';
  signal.throwIfAborted();
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: uploadType }), `image.${ext}`);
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

export async function uploadClipboardImage(input, signal, verify = () => {}) {
  signal.throwIfAborted();
  const file = await prepareTransferImage(input, clipboardImageLimit);
  if (file.bytes.length > clipboardImageLimit) throw new Error('单张图片超过 12 MiB');
  signal.throwIfAborted();
  verify();
  try {
    return await uploadPrimary(file, signal);
  } catch {
    // Cancellation or an edit must not cause another provider to receive the image.
    signal.throwIfAborted();
    verify();
    const backup = file.bytes.length <= uploadFileLimit ? file : await prepareTransferImage(input, uploadFileLimit);
    if (backup.bytes.length > uploadFileLimit) throw new Error('图片压缩后仍超出 ImgDrop 上传限制');
    signal.throwIfAborted();
    verify();
    return uploadImgDrop(backup, signal);
  }
}
