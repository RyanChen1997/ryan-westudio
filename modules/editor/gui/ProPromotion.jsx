import React from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { ArrowUpRight, ChevronUp, Sparkles, X } from 'lucide-react';
import './promotion/dialog.css';
import Offer from './promotion/Offer.jsx';
import Showcase from './promotion/Showcase.jsx';
import Compare from './promotion/Compare.jsx';

const website = 'https://westudio.airyanchen.cc/account';
const designs = {
  offer: { Content: Offer, width: '34rem' },
  showcase: { Content: Showcase, width: '50rem' },
  compare: { Content: Compare, width: '38rem' },
};
// Capture the preview choice before the editor clears the authentication URL.
const preview = new URLSearchParams(location.search).get('promo');
const variant = Object.hasOwn(designs, preview) ? preview : 'offer';

export function ProPromotionTab({ onClick, disabled }) {
  return <aside className="pro-dock" aria-label="Pro 版介绍">
    <Button label="升级到 WeStudio Pro" variant="secondary" className="pro-dock-button"
      icon={<Sparkles size={15} aria-hidden="true" />} aria-haspopup="dialog" isDisabled={disabled} onClick={onClick}>
      <Text as="span" className="pro-dock-title">升级到 WeStudio Pro <ChevronUp size={14} aria-hidden="true" /></Text>
    </Button>
  </aside>;
}

export function ProPromotion({ open, onOpenChange }) {
  const { Content, width } = designs[variant];
  const close = () => onOpenChange(false);
  const actions = <footer className="pro-actions">
    <Button label="前往官网购买 Pro" className="pro-buy" variant="primary" href={website}
      target="_blank" rel="noopener noreferrer" endContent={<ArrowUpRight size={17} aria-hidden="true" />} />
    <Button label="继续编辑" className="pro-continue" variant="ghost" onClick={close} />
  </footer>;
  return <Dialog isOpen={open} onOpenChange={onOpenChange} purpose="info" aria-label="升级到 WeStudio Pro"
    width={width} padding={0} maxHeight="calc(100dvh - 2rem)" className={`pro-promotion pro-${variant}`}>
    <section className="pro-surface" tabIndex={-1}>
      <IconButton label="关闭升级介绍" variant="ghost" className="pro-close" icon={<X size={18} />} onClick={close} />
      <Content actions={actions} />
    </section>
  </Dialog>;
}
