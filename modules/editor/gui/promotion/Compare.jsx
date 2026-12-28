import React from 'react';
import { Crown, Image, LayoutTemplate, Paintbrush, Send } from 'lucide-react';
import { templates } from '../../../templates/registry.mjs';
import './compare.css';

const rows = [
  [LayoutTemplate, '内置模板', `${templates.length} 套`, '55 套'],
  [Paintbrush, '参考版式', '手动调整样式', '复刻为私人模板'],
  [Image, '文章配图', '插入本地图片', 'AI 规划选图与制图'],
  [Send, '公众号', '无水印复制', '确认后推送到草稿箱'],
];

export default function Compare({ actions }) {
  return <section className="compare-content">
    <header>
      <h2>升级到 <strong>WeStudio Pro</strong></h2>
      <p>一次购买，永久使用，包含后续更新。</p>
    </header>
    <table aria-label="开源版与 Pro 版功能对比">
      <thead>
        <tr>
          <th scope="col">功能</th>
          <th scope="col">开源版</th>
          <th scope="col"><Crown size={17} aria-hidden="true" />Pro 版</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([Icon, label, open, pro]) => <tr key={label}>
          <th scope="row"><Icon size={16} aria-hidden="true" />{label}</th>
          <td>{open}</td>
          <td>{pro}</td>
        </tr>)}
      </tbody>
    </table>
    {actions}
  </section>;
}
