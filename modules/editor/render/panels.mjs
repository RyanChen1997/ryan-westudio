// Pure layout containers have no semantic identity and never appear in Markdown.
export const isLayoutContainer = type => type === 'designPanel' || type === 'articleRun';
export const isOuterBlock = type => type === 'masthead';
export function topLevelBlocks(content = []) {
  return content.flatMap(node => isLayoutContainer(node.type) ? topLevelBlocks(node.content) : [node]);
}

export function panelRanges(nodes, layout) {
  if (!layout?.panel) return [];
  const ranges = [];
  let start = -1, active = layout.panel.beforeHeading;
  const flush = end => { if (start !== -1) ranges.push([start, end]); start = -1; };
  nodes.forEach((node, index) => {
    if (isOuterBlock(node.type)) { flush(index); return; }
    if (node.type === 'heading' && node.attrs.level === 1 && !layout.panel.entire) {
      flush(index);
      active = true;
      if (layout.panel.includeHeading) start = index;
    } else if (active) {
      if (node.type === 'heading' && node.attrs.level === 2 && layout.panel.splitH2) flush(index);
      if (start === -1) start = index;
    }
  });
  flush(nodes.length);
  return ranges;
}

export function arrangePanels(doc, layout) {
  const content = topLevelBlocks(doc.content);
  const ends = new Map(panelRanges(content, layout));
  const result = [], split = content.some(n => isOuterBlock(n.type));
  for (let index = 0; index < content.length;) {
    const end = ends.get(index);
    const block = end === undefined ? content[index] : { type: 'designPanel', content: content.slice(index, end) };
    index = end ?? index + 1;
    if (!split || isOuterBlock(block.type)) result.push(block);
    else if (result.at(-1)?.type === 'articleRun') result.at(-1).content.push(block);
    else result.push({ type: 'articleRun', content: [block] });
  }
  return { ...doc, content: result };
}
