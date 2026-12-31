import React, { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Section } from '@astryxdesign/core/Section';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, ImagePlus, Images, Trash2 } from 'lucide-react';

const clamp = (track, index) => Math.max(0, Math.min(index, track.childElementCount - 1));
const stride = track => track.firstElementChild?.getBoundingClientRect().width || 1;
const currentIndex = track => clamp(track, Math.round(track.scrollLeft / stride(track)));
function go(track, index, animate = true) {
  track.scrollTo({ left: stride(track) * clamp(track, index),
    behavior: animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
}

// Touch and trackpads use the native scroller. Only a primary mouse drag
// needs assistance. Never write a document transaction just for scrolling.
function bindTrack(track, update, select) {
  let start;
  const scroll = () => update(currentIndex(track));
  const sync = () => {
    const id = track.children[currentIndex(track)]?.dataset.nodeId;
    if (id && !start && track.isConnected) select(id);
  };
  const key = event => {
    if (event.target !== track || event.altKey || event.metaKey || event.ctrlKey) return;
    const index = currentIndex(track);
    const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: track.childElementCount - 1 }[event.key];
    if (to == null) return;
    event.preventDefault(); event.stopPropagation(); go(track, to);
  };
  const down = event => {
    if (!event.isPrimary || event.pointerType !== 'mouse' || event.button !== 0) return;
    event.preventDefault();
    track.focus({ preventScroll: true });
    // Capture on the photo so a stationary click still reaches the normal replacement layer.
    start = { x: event.clientX, left: track.scrollLeft, pointer: event.pointerId, index: currentIndex(track), target: event.target };
    start.target.setPointerCapture(event.pointerId);
    track.style.scrollSnapType = 'none';
  };
  const move = event => {
    if (start?.pointer === event.pointerId) track.scrollLeft = start.left + start.x - event.clientX;
  };
  const stop = event => {
    if (!start || (event && event.pointerId !== start.pointer)) return;
    const { x, index, pointer, target } = start;
    start = null;
    const dx = event?.type === 'pointerup' ? x - event.clientX : 0;
    const delta = Math.abs(dx) > Math.min(40, stride(track) / 5) ? Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / stride(track))) : 0;
    if (target.hasPointerCapture(pointer)) target.releasePointerCapture(pointer);
    track.style.scrollSnapType = 'x mandatory';
    go(track, index + delta);
    if (event?.type === 'pointerup' && !delta) sync();
  };
  const prevent = event => event.preventDefault();
  const listeners = { scroll, scrollend: sync, keydown: key, pointerdown: down, pointermove: move, pointerup: stop,
    pointercancel: stop, lostpointercapture: stop, dragstart: prevent };
  for (const [name, fn] of Object.entries(listeners)) track.addEventListener(name, fn);
  const observer = new ResizeObserver(scroll);
  observer.observe(track);
  scroll();
  return () => {
    for (const [name, fn] of Object.entries(listeners)) track.removeEventListener(name, fn);
    observer.disconnect(); stop();
  };
}

function GalleryTools({ editor, group, revision, pick, replace, execute, busy }) {
  const [dom, setDom] = useState(null), [index, setIndex] = useState(0);
  useLayoutEffect(() => {
    const next = editor.view.nodeDOM(group.position);
    setDom(next?.hasAttribute('data-swipe-gallery') ? next : null);
  }, [editor, revision, group.position]);
  const track = dom?.firstElementChild;
  const select = useEffectEvent(nodeId => {
    // Keep the inspector's caption and replacement target on the visible photo.
    if (editor.isEditable && editor.state.selection.node?.attrs.id !== nodeId) {
      execute({ type: 'select', nodeId, node: true });
    }
  });
  useLayoutEffect(() => {
    if (track) return bindTrack(track, setIndex, select);
  }, [track]);
  const count = group.size - 2; // Each child is one image leaf.
  const active = Math.min(index, count - 1);
  useLayoutEffect(() => {
    if (!track || !track.isConnected) return;
    const selection = editor.state.selection;
    if (selection.node?.type.name === 'image' && selection.$from.parent.attrs.id === group.id) {
      go(track, selection.$from.index(), false);
    }
    setIndex(currentIndex(track));
  }, [editor, group.id, revision, track]);
  if (!track || !dom.isConnected) return null;
  const photo = () => track.children[currentIndex(track)]?.dataset.nodeId;
  const control = (label, Icon, onClick, disabled = false) =>
    <IconButton className="ui-icon-button" label={label} tooltip={label} variant="ghost" size="sm"
      icon={<Icon size={16} />} onClick={onClick} isDisabled={disabled} />;
  const shift = direction => execute({ type: 'movePhoto', nodeId: photo(), direction });
  return createPortal(
    <Section padding={0} role="group" aria-label="滑动图组操作" className="swipe-tools">
      <Section padding={0} className="swipe-nav">
        {control('上一张', ChevronLeft, () => go(track, active - 1), active === 0)}
        <output aria-label="照片序号">{active + 1} / {count}</output>
        {control('下一张', ChevronRight, () => go(track, active + 1), active === count - 1)}
      </Section>
      <Section padding={0} className="swipe-actions">
        {control('向前移动照片', ArrowLeft, () => shift(-1), busy || active === 0)}
        {control('向后移动照片', ArrowRight, () => shift(1), busy || active === count - 1)}
        {control('更换当前照片', Images, () => replace(photo()), busy)}
        {control('移除当前照片', Trash2, () => execute({ type: 'deleteNode', nodeId: photo() }), busy || count === 1)}
      </Section>
      <Button label="添加照片" size="sm" variant="secondary" icon={<ImagePlus size={15} />}
        onClick={() => pick(group.id)} isDisabled={busy} />
    </Section>, dom.lastElementChild);
}

export function SwipeGalleries({ api, snapshot, replace, execute, onError, onProgress }) {
  const input = useRef(null), request = useRef(null);
  const [busy, setBusy] = useState(false);
  const { session } = api;
  function pick(nodeId) {
    if (busy || !session.editor.isEditable) return;
    onError('');
    request.current = { nodeId, expectedRevision: session.revision };
    input.current.click();
  }
  useLayoutEffect(() => () => { request.current = null; onProgress(''); }, [onProgress]);
  async function importFiles(event) {
    const files = Array.from(event.target.files || []), captured = request.current;
    event.target.value = '';
    if (!captured || !files.length) return;
    const { nodeId, expectedRevision } = captured;
    setBusy(true);
    const current = () => request.current === captured && session.editor.isEditable;
    try {
      // Limit peak memory and preserve chooser order. Publish the batch atomically.
      const images = [];
      for (const file of files) {
        if (!current()) return;
        if (session.revision !== expectedRevision) throw new Error('文章已变更，请重新选择照片。');
        onProgress(`正在导入照片 ${images.length + 1} / ${files.length}`);
        const asset = await api.upload(file);
        images.push({ assetId: asset.id, alt: file.name });
      }
      if (current()) session.execute({ expectedRevision, operations: [{ type: 'appendPhotos', nodeId, images, focus: true }] });
    } catch (error) {
      if (current()) onError('本批照片未插入。' + error.message);
    } finally {
      if (request.current === captured) {
        request.current = null; setBusy(false); onProgress('');
      }
    }
  }
  return <>
    <input ref={input} className="editor-hidden" type="file" multiple aria-label="选择滑动图组照片"
      accept="image/png,image/jpeg,image/webp,image/gif" onCancel={() => { request.current = null; }} onChange={importFiles} />
    {snapshot.nodes.filter(n => n.type === 'photoGroup' && n.attrs.layout === 'swipe').map(group =>
      <GalleryTools key={group.id} editor={session.editor} group={group} revision={snapshot.revision}
        pick={pick} replace={replace} execute={execute} busy={busy} />)}
  </>;
}
