import React, { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { IconButton } from '@astryxdesign/core/IconButton';
import { useClipboard } from '@astryxdesign/core/hooks';
import { ArrowUpRight, Check, ChevronUp, Copy, Crown, MessageSquareText, X } from 'lucide-react';
import './promotion/dialog.css';
import Compare from './promotion/Compare.jsx';

const website = 'https://westudio.airyanchen.cc/account';
const upgradePrompt = '帮我把 skill `ryan-westudio` 升级到 pro';

function UpgradePrompt() {
  const { copy, isCopied } = useClipboard({ resetAfterMs: 3000 });
  const [manual, setManual] = useState(false);
  const prompt = useRef(null);
  const copied = isCopied && !manual;
  const label = copied ? '已复制' : '复制提示词';

  async function copyPrompt() {
    const ok = await copy(upgradePrompt);
    setManual(!ok);
    if (!ok && prompt.current) window.getSelection()?.selectAllChildren(prompt.current);
  }

  return <section className="pro-upgrade">
    <p role="status">
      <MessageSquareText size={17} aria-hidden="true" />
      {manual ? '请手动复制这句话，发给 AI 助手' : copied ? '已复制，请粘贴到当前 AI 对话并发送' : '一句话让 AI 帮你升级 pro'}
    </p>
    <label className="pro-prompt">
      <q ref={prompt} title={upgradePrompt} data-manual={manual || undefined}>{upgradePrompt}</q>
      <Button label={label} aria-label={label} variant="primary" className="pro-copy"
        icon={copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        onClick={copyPrompt} />
    </label>
  </section>;
}

export function ProPromotionTab({ dockRef, onClick, disabled }) {
  return <aside ref={dockRef} className="pro-dock" aria-label="Pro 版介绍">
    <Button label="升级到 WeStudio Pro" variant="primary" size="sm" className="pro-dock-button"
      icon={<Crown size={14} aria-hidden="true" />} aria-haspopup="dialog" isDisabled={disabled} onClick={onClick}
      endContent={<ChevronUp size={14} aria-hidden="true" />} />
  </aside>;
}

export function ProPromotion({ open, onOpenChange, dockRef }) {
  const flight = useRef(null);
  const close = () => onOpenChange(false);
  // Escape or an AI layout lock can dismiss the modal mid-flight.
  useLayoutEffect(() => () => {
    if (!flight.current) return;
    flight.current.onfinish = null;
    delete flight.current.effect.target.dataset.minimizing;
    flight.current.cancel();
    flight.current = null;
  }, [open]);

  function minimize(event) {
    if (flight.current) return;
    const dialog = event.currentTarget.closest('dialog');
    const dock = dockRef.current?.getBoundingClientRect();
    if (!dialog?.animate || !dock?.width || !dock.height || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return close();
    }
    const box = dialog.getBoundingClientRect();
    const x = dock.left - box.left + (dock.width - box.width) / 2;
    const y = dock.top - box.top + (dock.height - box.height) / 2;
    // Crop symmetrically as the card shrinks to avoid stretching the comparison table.
    const scale = dock.width / box.width;
    const radius = parseFloat(getComputedStyle(dockRef.current).borderRadius) / scale;
    const crop = (box.height - dock.height / scale) / 2;
    dialog.dataset.minimizing = '';
    const animation = dialog.animate([
      { transform: 'none', clipPath: 'inset(0 round var(--panel-radius))' },
      { transform: `translate(${x}px,${y}px) scale(${scale})`, clipPath: `inset(${crop}px 0 round ${radius}px)` },
    ], { duration: 380, easing: 'cubic-bezier(.38,0,.18,1)', fill: 'forwards' });
    animation.onfinish = close;
    flight.current = animation;
  }
  const actions = <>
    <UpgradePrompt />
    <footer className="pro-actions">
      <Button label="前往官网购买 Pro" className="pro-buy" variant="ghost" href={website}
        target="_blank" rel="noopener noreferrer" endContent={<ArrowUpRight size={16} aria-hidden="true" />} />
      <Button label="继续编辑" className="pro-continue" variant="ghost" onClick={close} />
    </footer>
  </>;
  return <Dialog isOpen={open} onOpenChange={onOpenChange} purpose="info" aria-label="升级到 WeStudio Pro"
    width="38rem" padding={0} maxHeight="calc(100dvh - 2rem)" className="pro-promotion pro-compare">
    <section className="pro-surface" tabIndex={-1}>
      <IconButton label="关闭升级介绍" variant="ghost" className="pro-close" icon={<X size={18} />} onClick={minimize} />
      <Compare actions={actions} />
    </section>
  </Dialog>;
}
