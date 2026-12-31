import React, { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { liveImage } from '../render/paiban-design.mjs';

import { bindPhotoPan } from './photo-pan.mjs';

// The mask is a transient sibling of EditorContent; hit testing stays on the image.
export function PhotoReplaceLayer({ editor, snapshot, onChoose, onPosition }) {
  const [photo, setPhoto] = useState(null), mask = useRef(null);
  const hit = useEffectEvent(img => {
    if (!(img instanceof HTMLImageElement)) return null;
    const id = img.closest('[data-article-node="image"]')?.dataset.nodeId;
    const node = id && snapshot.nodes.find(n => n.id === id);
    if (!node || img.getAttribute('src') !== liveImage(node.attrs.src)) return null;
    const track = img.closest('[data-swipe-gallery] > [role="group"]');
    return { img, id, track, group: !track && !!img.closest('[data-article-node="photoGroup"]'), cropX: node.attrs.cropX, cropY: node.attrs.cropY };
  });
  const choose = useEffectEvent(id => onChoose(id));
  const commit = useEffectEvent((nodeId, x, y) => onPosition({ type: 'positionPhoto', nodeId, x, y }));
  useLayoutEffect(() => {
    const root = editor.view.dom;
    let dragging = false, swipe;
    const over = e => { if (e.pointerType !== 'touch') setPhoto(hit(e.target)); };
    const out = () => setPhoto(null);
    const down = e => {
      dragging = false;
      swipe = e.target.closest('[data-swipe-gallery] img') ? { id:e.pointerId, x:e.clientX, y:e.clientY } : null;
    };
    const drag = () => { dragging = true; out(); };
    const move = e => {
      if (e.pointerId === swipe?.id && !dragging && Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) >= 5) drag();
    };
    const end = e => {
      if (e.pointerId !== swipe?.id) return;
      if (e.type === 'pointercancel') drag(); else move(e);
      swipe = null;
    };
    const click = e => { const target = hit(e.target); if (target && !dragging && editor.isEditable) choose(target.id); };
    const key = e => {
      if (e.target.closest('[data-block-ui]') || e.shiftKey || e.metaKey || e.ctrlKey || e.isComposing || !editor.isEditable) return;
      const { node, $from } = editor.state.selection;
      if (node?.type.name !== 'image') return;
      if (e.key === 'Enter' && !e.altKey) { e.preventDefault(); e.stopPropagation(); choose(node.attrs.id); return; }
      if (!e.altKey || $from.parent.type.name !== 'photoGroup' || $from.parent.attrs.layout === 'swipe') return;
      const delta = { ArrowLeft: [5, 0], ArrowRight: [-5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
      if (!delta) return;
      e.preventDefault(); e.stopPropagation();
      const bound = n => Math.min(100, Math.max(0, n));
      commit(node.attrs.id, bound(node.attrs.cropX + delta[0]), bound(node.attrs.cropY + delta[1]));
    };
    root.addEventListener('pointerover', over); root.addEventListener('pointerout', out);
    root.addEventListener('pointerdown', down); root.addEventListener('dragstart', drag);
    root.addEventListener('pointermove', move); root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    const unbind = bindPhotoPan(root, { hit, editor, commit, onDrag: drag });
    root.addEventListener('click', click); root.addEventListener('keydown', key, true);
    return () => {
      unbind();
      root.removeEventListener('pointerover', over); root.removeEventListener('pointerout', out);
      root.removeEventListener('pointerdown', down); root.removeEventListener('dragstart', drag);
      root.removeEventListener('pointermove', move); root.removeEventListener('pointerup', end); root.removeEventListener('pointercancel', end);
      root.removeEventListener('click', click); root.removeEventListener('keydown', key, true);
    };
  }, [editor, snapshot.assets]);
  useLayoutEffect(() => {
    if (!photo) return;
    const layer = mask.current, parent = layer.offsetParent;
    const measure = () => {
      if (!parent || !photo.img.isConnected || hit(photo.img)?.id !== photo.id) { setPhoto(null); return; }
      const r = photo.img.getBoundingClientRect(), p = parent.getBoundingClientRect();
      // The neighboring slide may be only partially visible. Clip the mask to the scroller.
      const bounds = photo.track?.getBoundingClientRect() ?? r;
      const left = Math.max(r.left, bounds.left), width = Math.max(0, Math.min(r.right, bounds.right) - left);
      Object.assign(layer.style, { left: `${left - p.left}px`, top: `${r.top - p.top}px`, width: `${width}px`, height: `${r.height}px`, borderRadius: getComputedStyle(photo.img).borderRadius });
      layer.dataset.compact = String(width < 90 || r.height < 32);
    };
    measure(); const observer = new ResizeObserver(measure); observer.observe(parent); observer.observe(photo.img);
    const dismiss = () => setPhoto(null);
    photo.track?.addEventListener('scroll', dismiss);
    return () => { observer.disconnect(); photo.track?.removeEventListener('scroll', dismiss); };
  }, [photo, snapshot.revision]);
  return photo && <section ref={mask} className="photo-replace-mask" aria-hidden="true"><ImagePlus size={18} /><span>{photo.group ? '拖动取景 · 点击换图' : '更换图片'}</span></section>;
}
