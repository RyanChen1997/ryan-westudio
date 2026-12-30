import sharp from 'sharp';

const jpeg = { quality: 82, mozjpeg: true };

// The project keeps its originals. Copy and draft uploads use the same encoding,
// irrespective of image count, source size, role or expected savings.
export async function prepareTransferImage(input, maxBytes = Infinity) {
  const image = sharp(input, { limitInputPixels: 40_000_000 });
  const { format, hasAlpha } = await image.metadata();
  if (format === 'gif') return { bytes: input, mime: 'image/gif', ext: 'gif' };

  const transparent = hasAlpha && !(await image.stats()).isOpaque;
  let bytes = transparent ? input : await image.clone().jpeg(jpeg).toBuffer();

  // Enforce a receiver's hard byte limit only after the full-size copy is ready.
  // Always retry from source to avoid repeated JPEG compression.
  if (bytes.length > maxBytes) {
    const resized = image.resize({ width: 960, height: 960, fit: 'inside', withoutEnlargement: true });
    bytes = await (transparent ? resized.png({ palette: true }) : resized.jpeg(jpeg)).toBuffer();
  }
  return transparent ? { bytes, mime: 'image/png', ext: 'png' } : { bytes, mime: 'image/jpeg', ext: 'jpg' };
}
