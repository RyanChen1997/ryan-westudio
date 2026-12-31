import placeholderURL from './assets/photo-placeholder.png?no-inline';
import { photoCount, photoLayout } from '../core/insert-presets.mjs';

// A real project PNG, not a transient DOM placeholder: even half-filled layouts can
// be saved, copied, reopened and undone through the ordinary image lifecycle.
const registered = new WeakMap();
export async function insertPhotoLayout(api, layoutId, placement, stillCurrent) {
  const session = api.session, expectedRevision = session.revision;
  // Two starter slots, not a limit on the number of slides.
  const count = layoutId === 'swipe' ? 2 : photoCount(photoLayout(layoutId));
  let asset = registered.get(session);
  if (!asset) {
    const response = await fetch(placeholderURL);
    if (!response.ok) throw new Error('未能读取本地占位图');
    const blob = await response.blob();
    if (!stillCurrent() || !session.editor.isEditable) return;
    asset = await api.upload(blob);
    registered.set(session, asset);
  }
  if (!stillCurrent() || !session.editor.isEditable) return;
  const image = { assetId: asset.id, alt: '' };
  const block = count === 1 ? { block: 'image', ...image } : {
    block: 'photoGroup', layout: layoutId, images: Array.from({ length: count }, () => image),
  };
  session.execute({ expectedRevision, operations: [{ ...placement, ...block, focus: true }] });
}
