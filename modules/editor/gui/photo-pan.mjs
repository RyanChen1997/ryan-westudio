// Preview on the existing image; only pointerup is allowed to write a transaction.
export function bindPhotoPan(root, { hit, editor, commit, onDrag }) {
  let pan;
  const stop = () => {
    if (!pan) return;
    const { img, pointerId, original } = pan; pan = null;
    img.style.objectPosition = original;
    if (img.hasPointerCapture(pointerId)) img.releasePointerCapture(pointerId);
  };
  const down = e => {
    const photo = hit(e.target);
    if (pan || !editor.isEditable || !photo?.group || !e.isPrimary || e.button !== 0) return;
    const img = photo.img, { width, height } = img.getBoundingClientRect();
    if (!img.naturalWidth || !img.naturalHeight || !width || !height) return;
    const zoom = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    pan = { ...photo, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, doc: editor.state.doc,
      overflowX: img.naturalWidth * zoom - width, overflowY: img.naturalHeight * zoom - height,
      original: img.style.objectPosition, moved: false };
    e.preventDefault(); img.setPointerCapture(e.pointerId);
  };
  const position = (initial, delta, overflow) => overflow < 1 ? initial : Math.min(100, Math.max(0, Math.round(initial - 100 * delta / overflow)));
  const move = e => {
    if (!pan || e.pointerId !== pan.pointerId) return;
    const dx = e.clientX - pan.startX, dy = e.clientY - pan.startY;
    if (!pan.moved && Math.hypot(dx, dy) < 5) return;
    if (!pan.moved) onDrag();
    pan.moved = true;
    if (!editor.isEditable || editor.state.doc !== pan.doc || !pan.img.isConnected) { stop(); return; }
    pan.x = position(pan.cropX, dx, pan.overflowX); pan.y = position(pan.cropY, dy, pan.overflowY);
    pan.img.style.objectPosition = `${pan.x}% ${pan.y}%`;
  };
  const up = e => {
    if (!pan || e.pointerId !== pan.pointerId) return;
    move(e);
    const result = pan; stop();
    if (result?.moved && (result.cropX !== result.x || result.cropY !== result.y)) commit(result.id, result.x, result.y);
  };
  const cancel = e => { if (pan?.pointerId === e.pointerId) { onDrag(); stop(); } };
  const interrupt = () => { if (pan) { onDrag(); stop(); } };
  const changed = () => { if (pan && editor.state.doc !== pan.doc) interrupt(); };
  editor.on('transaction', changed); window.addEventListener('blur', interrupt);
  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel, lostpointercapture: cancel };
  for (const [event, fn] of Object.entries(listeners)) root.addEventListener(event, fn);
  return () => {
    stop(); editor.off('transaction', changed); window.removeEventListener('blur', interrupt);
    for (const [event, fn] of Object.entries(listeners)) root.removeEventListener(event, fn);
  };
}
