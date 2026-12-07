import { topLevelBlocks } from '../render/panels.mjs';
import { Node, mergeAttributes } from '@tiptap/core';

// None belongs to the block group: a masthead is an optional document prefix,
// never a chapter, list item, card or section-panel child.
export const mastheadParts = ['mastTitle', 'mastSubtitle', 'mastQuote'];
export const mastheadNodes = ['masthead', ...mastheadParts];
export const mastheadExtensions = mastheadNodes.map(name => Node.create({
  name, content: name === 'masthead' ? 'mastTitle mastSubtitle? mastQuote?' : 'inline*',
  defining: true, isolating: name === 'masthead',
  parseHTML: () => [{ tag: `[data-mast-role="${name}"]` }],
  renderHTML: ({ HTMLAttributes }) => [name === 'masthead' ? 'section' : 'p', mergeAttributes(HTMLAttributes, { 'data-mast-role': name }), 0],
}));

// Only the first body block can be absorbed; never move prose across other blocks.
export function mastheadActions(doc, id) {
  const [first, next] = topLevelBlocks(doc.content);
  if (first?.type !== 'masthead') return first?.attrs?.id === id && ['paragraph','heading'].includes(first.type) ? ['title'] : [];
  if (first.attrs.id === id) return ['unwrap'];
  if (next?.attrs?.id !== id || next.type !== 'paragraph') return [];
  if (first.content.some(n => n.type === 'mastQuote')) return [];
  return first.content.length === 1 ? ['subtitle','quote'] : ['quote'];
}

// Parse the enclosed Markdown with the same inline lexer as ordinary prose.
// Only the declared roles are legal; never discard unexpected blocks or marks.
export function mastheadRule(state, start, end, silent) {
  const line = n => state.src.slice(state.bMarks[n] + state.tShift[n], state.eMarks[n]);
  if (line(start) !== ':::masthead') return false;
  if (silent) return true;
  let close = start + 1;
  while (close < end && line(close) !== ':::') {
    if (line(close) === ':::masthead') throw new Error('题头不能嵌套');
    close++;
  }
  if (close === end) throw new Error('题头缺少 ::: 结束标记');
  const tokens = [];
  state.md.block.parse(state.getLines(start + 1, close, state.blkIndent, false), state.md, state.env, tokens);
  let i = 0;
  const take = type => { if (tokens[i++]?.type !== type) throw new Error('题头格式：总标题、可选副标题、可选 > 引言，各一段'); };
  const part = role => {
    take('paragraph_open');
    const text = tokens[i]; take('inline'); take('paragraph_close');
    // Reserved only inside a masthead, for an editable temporarily empty field.
    if (text.content === ':::empty') text.content = '';
    state.push(`${role}_open`, 'p', 1); state.tokens.push(text); state.push(`${role}_close`, 'p', -1);
  };
  state.push('masthead_open', 'section', 1); part('mastTitle');
  if (tokens[i]?.type === 'paragraph_open') part('mastSubtitle');
  if (tokens[i]?.type === 'blockquote_open') { take('blockquote_open'); part('mastQuote'); take('blockquote_close'); }
  if (i !== tokens.length) throw new Error('题头仅支持总标题、副标题和一段引言');
  state.push('masthead_close', 'section', -1); state.line = close + 1; return true;
}
