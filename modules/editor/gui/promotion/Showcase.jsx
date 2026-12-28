import React, { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ArrowRight, Feather } from 'lucide-react';
import flowers from '../../../../assets/readme/clone-wechat-frost-chrysanthemum.webp';
import weekly from '../../../../assets/readme/clone-wechat-bci-weekly.webp';
import art from '../../../../assets/readme/clone-wechat-spring-art-guide.webp';
import './showcase.css';

const samples = [
  { name: '花饰随笔', image: flowers, detail: '橙色花饰章牌与金色细线' },
  { name: '行业周报', image: weekly, detail: '蓝色箭头标题与圆形序号' },
  { name: '艺术指南', image: art, detail: '双色圆晕标题与细框正文' },
];

export default function Showcase({ actions }) {
  const [sample, setSample] = useState(samples[0]);
  return <section className="showcase">
    <header>
      <p className="showcase-brand"><Feather size={18} aria-hidden="true" />WeStudio Pro</p>
      <h2>喜欢的排版，下篇直接用</h2>
      <p>把公众号文章链接或截图发给 AI，复刻版式，存进你的私人模板库。</p>
    </header>
    <nav className="showcase-samples" aria-label="切换复刻样例">
      {samples.map(item => <Button key={item.name} label={item.name} variant="ghost" size="sm"
        aria-pressed={sample === item} onClick={() => setSample(item)} />)}
    </nav>
    <section className="showcase-proof" aria-live="polite" aria-atomic="true">
      {['参考文章', '复刻效果'].map(label => <figure key={label}>
        <figcaption>{label}</figcaption>
        <picture>
          <img src={sample.image} alt={label + '的' + sample.detail} />
        </picture>
      </figure>)}
      <ArrowRight className="showcase-arrow" aria-hidden="true" size={20} />
    </section>
    <section className="showcase-offer">
      <p>一次买断，永久使用</p>
      {actions}
    </section>
  </section>;
}
