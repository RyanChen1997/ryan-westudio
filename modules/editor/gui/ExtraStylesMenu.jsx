import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { ChevronRight, LayoutGrid, ImagePlus, MoveHorizontal } from 'lucide-react';
import { photoLayouts } from '../core/insert-presets.mjs';
import welcomeCover from './assets/welcome-banner.jpg';

// Display metadata only. These cards cannot produce document nodes or fetch a style library.
const covers = import.meta.glob('./assets/guide-covers/*.png', { eager: true, query: '?url', import: 'default' });
const previews = [
  { name: '热烈欢迎', cover: welcomeCover },
  ...[['olive','橄榄星光关注'], ['wash','水蓝笔触关注'], ['signal','渐变声线关注'], ['blush','粉笺卷角关注'],
    ['berry','浆果双栏名片'], ['orange','橙角胶囊名片'], ['ice','冰蓝飘带名片'], ['meadow','草绿波浪名片']]
    .map(([id, name]) => ({ name, cover: covers[`./assets/guide-covers/${id}.png`] })),
  { name: '红心点个喜欢', symbol: '♥' }, { name: '截图复刻小样式', symbol: '▧' },
];
function Preview({ card }) {
  if (card.symbol) return <Text aria-hidden="true" className="style-preview-symbol">{card.symbol}</Text>;
  if (card.cover) return <img src={card.cover} alt="" />;
  if (card.id === 'swipe') return <section className="photo-mini swipe-mini" aria-hidden="true">
    <section><i /><i /><i /></section><MoveHorizontal size={16} />
  </section>;
  if (card.rows) return <section className="photo-mini" aria-hidden="true">{card.rows.map((n, row) =>
    <section key={row}>{Array.from({ length: n }, (_, col) => <i key={col} />)}</section>)}</section>;
  return null;
}
const preferredWidth = 540; // Two ~255px cards instead of two ~125px cards.
const minSideWidth = 300;
export function ExtraStylesMenu({ photos = false, open, setOpen, trigger, busy, onChoose }) {
  const label = photos ? '图片' : '其他样式', Icon = photos ? ImagePlus : LayoutGrid;
  const cards = photos ? photoLayouts : previews;
  const surface = useRef(null), timer = useRef(null), enter = useRef(false), id = useId();
  function show(focus = false) {
    clearTimeout(timer.current); enter.current = focus;
    setOpen(true);
    if (focus && open) surface.current?.querySelector('.extra-style-card')?.focus();
  }
  function leave(e) {
    if (e.pointerType !== 'mouse' || busy) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (!surface.current?.contains(document.activeElement)) setOpen(false); }, 180);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!open) return;
    const pane = surface.current, row = trigger.current, parent = row.closest('.astryx-popover') || row;
    // A native child popover escapes the parent's scroll clipping but stays in its dismissal tree.
    pane.showPopover();
    const place = () => {
      const a = row.getBoundingClientRect(), p = parent.getBoundingClientRect(), pad = 6;
      const right = innerWidth - pad - a.right, left = a.left - pad;
      const side = right >= preferredWidth || (right >= minSideWidth && right >= left) ? 'right' : left >= minSideWidth ? 'left' : 'vertical';
      const w = Math.min(preferredWidth, side === 'right' ? right : side === 'left' ? left : innerWidth - pad * 2);
      const below = innerHeight - pad - p.bottom, above = p.top - pad, down = below >= above;
      pane.style.width = `${w}px`;
      pane.style.maxHeight = `${Math.min(480, side === 'vertical' ? Math.max(100, below, above) : innerHeight - pad * 2)}px`;
      const h = pane.offsetHeight;
      const x = side === 'right' ? a.right : side === 'left' ? a.left - w : p.left;
      const y = side !== 'vertical' ? a.top : down ? p.bottom : p.top - h;
      pane.style.left = `${Math.max(pad, Math.min(x, innerWidth - w - pad))}px`;
      pane.style.top = `${Math.max(pad, Math.min(y, innerHeight - h - pad))}px`;
    };
    place(); if (enter.current) pane.querySelector('.extra-style-card')?.focus({ preventScroll: true });
    const ro = new ResizeObserver(place); ro.observe(parent); ro.observe(pane);
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    return () => { ro.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); if (pane.matches(':popover-open')) pane.hidePopover(); };
  }, [open, photos, trigger]);
  return <div onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={leave}>
    <Button ref={trigger} label={label} role="menuitem" aria-haspopup={photos?'menu':'dialog'} aria-expanded={open} aria-controls={open ? id : undefined}
      variant="ghost" className="block-menu-item" icon={<Icon size={16} />} isDisabled={busy}
      onPointerEnter={e => { if (e.pointerType === 'mouse' && !busy) show(); }} onClick={() => show(true)}
      onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); show(true); } }}>
      <Text className="block-menu-label extra-style-label">{label}<ChevronRight size={14} /></Text>
    </Button>
    {open && <div ref={surface} id={id} role={photos?'menu':'dialog'} aria-label={label} popover="manual" className="extra-style-grid" data-block-ui
      onPointerEnter={() => clearTimeout(timer.current)} onKeyDown={e => {
        const steps = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 };
        if (!(e.key in steps) && !['Home','End'].includes(e.key)) return;
        e.preventDefault(); e.stopPropagation(); const items = [...surface.current.querySelectorAll('.extra-style-card')], at = items.indexOf(document.activeElement);
        if (e.key === 'ArrowLeft' && at <= 0) { setOpen(false); trigger.current?.focus(); return; }
        items[e.key === 'Home' ? 0 : e.key === 'End' ? items.length-1 : Math.max(0, Math.min(items.length-1, at + steps[e.key]))]?.focus();
      }}>
      {cards.map(card => <button type="button" key={card.name} aria-label={photos ? card.name : card.name + '（Pro）'} role={photos ? 'menuitem' : 'button'}
        aria-haspopup={photos ? undefined : 'dialog'} className="extra-style-card" disabled={busy} onClick={() => photos ? onChoose(card.id) : onChoose()}>
        <Preview card={card} /><Text>{card.name}</Text>{!photos && <span className="locked-badge" aria-hidden="true">Pro</span>}
      </button>)}
    </div>}
  </div>;
}
