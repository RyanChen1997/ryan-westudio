import React from 'react';
import { Crown, FileText, LayoutTemplate, Paintbrush, Send } from 'lucide-react';
import { templates } from '../../../templates/registry.mjs';
import { proTemplateCount } from '../../../../package.json';
import './compare.css';

const rows = [
  [LayoutTemplate, '内置模板', `${templates.length} 套`, <><strong>{proTemplateCount}</strong> 套</>],
  [FileText, '文章排版', '套用内置模板', <>复刻喜欢的文章排版<br />生成私人模板</>],
  [Paintbrush, '局部样式', '手动调整样式', '复刻静态和动态样式'],
  [Send, '公众号草稿', '手动复制粘贴', '一键推送到草稿箱'],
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
