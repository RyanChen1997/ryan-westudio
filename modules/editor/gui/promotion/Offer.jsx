import React from 'react';
import { VStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import './offer.css';

const benefits = [
  ['版式复刻', '把喜欢的公众号版式存为私人模板'],
  ['AI 配图', '按文章内容规划、挑选和制作配图'],
  ['推送草稿', '确认后，一键推送到公众号草稿箱'],
];

// Offset both lobes of the ribbon around a shared crossing.
const ribbon = <svg className="offer-ribbon" aria-hidden="true" viewBox="-120 -70 240 140" fill="none" stroke="currentColor">
  {Array.from({ length: 19 }, (_, i) => {
    const t = i - 9, x = 97 + t * 1.5;
    return <path key={i} opacity={0.95 - Math.abs(t) * 0.05}
      d={`M${-x} ${t} C${-x} ${-69 - t} -45 -63 0 ${t * 1.3}
        S${x} ${69 + t} ${x} ${-t} C${x} ${-69 + t} 45 -63 0 ${-t * 1.3}
        S${-x} ${69 - t} ${-x} ${t} Z`} />;
  })}
</svg>;

export default function Offer({ actions }) {
  return <VStack className="offer-content" gap={0}>
    <header className="offer-header">
      <Text weight="semibold" color="inherit" className="offer-brand">WeStudio <b>Pro</b></Text>
      <Heading level={2} color="inherit" className="offer-heading">一次买断<br /><strong>永久使用</strong></Heading>
      <Text as="p" className="offer-updates">含 55 套内置模板和后续更新</Text>
      {ribbon}
    </header>
    <dl className="offer-benefits">
      {benefits.map(([title, detail]) => <React.Fragment key={title}>
        <dt>{title}</dt>
        <dd>{detail}</dd>
      </React.Fragment>)}
    </dl>
    {actions}
  </VStack>;
}
