import { themedTemplate } from '../../templates/color-themes.mjs';
import { getTemplate } from '../../templates/registry.mjs';
import { mastheadStyles } from './masthead.mjs';
import { arrangePanels, topLevelBlocks } from './panels.mjs';
import { codeBlockInnerStyle, decorationImageStyle, joinCSS, visualCSS } from './visual-style.mjs';
import { cellAlignment, tableStyles } from '../core/table.mjs';
import { photoLayout } from '../core/insert-presets.mjs';
import { IMAGE_SCALE_MAX } from '../core/image-scale.mjs';

// A slot tree contains only renderer-owned elements, declared CSS, and named slots.
// Neither the template nor user content supplies executable HTML or selects the writing path.
const element = (tag, css, children = [], attrs = {}) => [tag, css, children, attrs];
// Shared styles for semantic elements not available in the source template protocol.
const fallbackTokens = {
  code: 'font-family:monospace;background-color:var(--weui-BG-3,#f0f2f4);padding:2px 4px;',
  codeBlock: 'font-family:monospace;white-space:pre-wrap;background-color:var(--weui-BG-3,#f0f2f4);padding:16px;margin:20px 0;line-height:1.7;',
  caption: 'font-size:13px;color:#777777;text-align:center;margin:8px 0 20px;',
  link: 'color:#325d7a;text-decoration:underline;',
};
const isTextSlot = node => typeof node !== 'string' && node[2].includes('$text');
const mapTree = (tree, fn) => typeof tree === 'string' ? tree : fn([tree[0], tree[1], tree[2].map(child => mapTree(child, fn)), tree[3]]);
const swapSlot = (tree, name, replacement) => typeof tree === 'string' ? tree === name ? replacement : tree : [tree[0], tree[1], tree[2].map(child => swapSlot(child, name, replacement)), tree[3]];
const listTypes = { bulletList: 'list', orderedList: 'steps' };
const romanDigits = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
function romanNumeral(number) {
  if (!Number.isInteger(number) || number < 1 || number > 3999) return String(number);
  let result = '';
  for (const [value, digit] of romanDigits) {
    result += digit.repeat(Math.floor(number / value));
    number %= value;
  }
  return result;
}
export const renderAssetRef = (id, role, themeId) => `template:${id}:${role}${themeId ? ':' + themeId : ''}`;
export const liveImage = ref => {
  if (ref === 'builtin:butterfly') return '/api/design-assets/butterfly.png';
  if (ref.startsWith('asset:')) return `/assets/${ref.slice(6)}`;
  if (ref.startsWith('template:')) {
    const [, id, role, themeId] = ref.split(':');
    return `/api/design-assets/${id}/${role}.png${themeId ? '?theme=' + themeId : ''}`;
  }
  return ref;
};

const isChapter = node => node.type === 'heading' && node.attrs.level === 1;

export function importedOuterCSS(doc, template) {
  const margin = doc.attrs.pageMargin ?? template.layout.pageMargin;
  const first = template.tokens.firstChapter;
  const chapterCSS = first && topLevelBlocks(doc.content).some(isChapter) ? first.outer : '';
  // Export has no Astryx shell; keep inherited article metrics equal when a preset omits them.
  return joinCSS('font-size:14px;line-height:1.5', template.tokens.outer, chapterCSS,
    `padding-left:${margin}px;padding-right:${margin}px;white-space:normal;tab-size:8`);
}

export function importedMarks(template) {
  const { strong, headingStrong, em, link, code } = template.tokens.inline;
  return { bold: strong, headingBold: headingStrong === undefined ? undefined : joinCSS(strong, headingStrong),
    italic: em, link: link ?? fallbackTokens.link, code: code ?? fallbackTokens.code };
}

function scaledImage(tree, scale) {
  if (scale == null || scale === IMAGE_SCALE_MAX) return tree;
  return mapTree(tree, item => {
    if (item[0] !== 'img' || item[3].src !== '$image') return item;
    const css = item[1];
    const templateWidth = css.match(/(?:^|;)\s*width:\s*(\d+(?:\.\d+)?)%\s*(?:;|$)/)?.[1];
    const width = (templateWidth ?? IMAGE_SCALE_MAX) * scale / IMAGE_SCALE_MAX;
    const image = element(item[0], joinCSS(css, `width:${width}%;height:auto;margin-left:auto;margin-right:auto`), item[2], item[3]);
    // For natural-size designs, measure the percentage against the intrinsic
    // width constrained by the article and the template's original height cap.
    return templateWidth ? image : element('section', 'width:fit-content;max-width:100%;margin-left:auto;margin-right:auto', [image]);
  });
}

export function presentation(input, { arrange = true } = {}) {
  const template = themedTemplate(getTemplate(input.attrs.templateId),input.attrs.themeId);
  const t = template.tokens;
  const blocks = t.blocks ?? {};
  const doc = arrange ? arrangePanels(input, template.layout) : input;
  const counts = new Map();
  let chapters = 0;
  function sequence(items, context, { end = true, wrapper = null, list = null, topLevel = false } = {}) {
    return items.map((node, index) => plan(node, context, end && index === items.length - 1, wrapper, list && { ...list, index }, topLevel));
  }
  function plan(node, context, last, wrapper, list, topLevel = false) {
    const { type, attrs: a = {}, content: children = [] } = node;
    const role = t.roles[context] ?? t.roles.card;
    let tree, inside = [], number = 0, itemNumber = 0;
    if (type === 'masthead') {
      const styles = mastheadStyles(template, doc.attrs.pageMargin);
      tree = element('section', styles.masthead, ['$children']);
      if (styles.art) {
        const picture = element('img', styles.art, [], { src: '@asset:masthead', 'aria-hidden': 'true', 'data-decorative': 'true' });
        tree = element('section', styles.frame, styles.above ? [picture, tree] : [tree, picture]);
      }
      inside = children.map(part => ({ node: part, templateId: template.id, inside: [],
        tree: element('p', joinCSS(styles[part.type], visualCSS(part.attrs)), ['$text']) }));
    } else if (type === 'articleRun') {
      tree = element('section', joinCSS('display:flow-root', importedOuterCSS(doc, template)), ['$children']);
      inside = sequence(children, context, { end: last, topLevel });
    } else if (type === 'designPanel') {
      const frames = template.layout.panel?.frames ?? [['section', '']];
      tree = frames.reduceRight((inner, [tag, css]) => element(tag, css, [inner]), '$children');
      inside = sequence(children, context, { end: last, topLevel });
    } else if (type === 'heading') {
      if (t.numbered.includes(a.level)) { number = (counts.get(a.level) || 0) + 1; counts.set(a.level, number); }
      // Panels are transparent, but headings inside content containers are not chapters.
      const chapter = t.firstChapter && topLevel && isChapter(node) ? ++chapters : 0;
      const key = `h${a.level}`, cycle = role[`${key}Cycle`];
      const index = chapter ? chapter - 2 : number - 1;
      const shape = chapter === 1 ? t.firstChapter.heading : cycle ? cycle[index % cycle.length] : role[key];
      const [tag, css, parts, attrs] = shape;
      tree = element(tag, css, parts, { ...attrs, role: 'heading', 'aria-level': a.level });
      if (a.fontSize || a.color) tree = mapTree(tree, item => isTextSlot(item) ? element(item[0], joinCSS(item[1], visualCSS({ fontSize: a.fontSize, color: a.color })), item[2], item[3]) : item);
    } else if (type === 'paragraph') {
      tree = list?.first ? element('span', 'display:inline;', ['$text']) : role[last ? 'paragraphLast' : 'paragraph'];
    } else if (type === 'photoGroup' && a.layout === 'swipe') {
      // Native, script-free scrolling in both the editor and copied HTML. A sliver
      // of the next picture is a swipe cue even without editor controls.
      const track = element('section', 'display:block;box-sizing:border-box;width:100%;max-width:100%;overflow-x:auto;overflow-y:hidden;white-space:nowrap;text-align:left;font-size:0;line-height:0;letter-spacing:0;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch',
        ['$children'], { role: 'group', 'aria-label': '左右滑动查看照片' });
      tree = element('section', 'display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;margin:16px 0;text-indent:0', [track]);
      inside = children.map(child => {
        const photo = element('img', `display:block;width:${child.attrs.scale ?? 100}%;max-width:100%;height:auto;aspect-ratio:4/3;object-fit:contain;margin:0 auto;border:0`, [], { src: '$image' });
        const slide = 'display:inline-block;box-sizing:border-box;vertical-align:top;white-space:normal;scroll-snap-align:start;scroll-snap-stop:always;text-align:center;' +
          (children.length === 1 ? 'width:100%' : 'width:94%;padding-right:1.5%');
        return { node: child, inside: [], templateId: template.id, tree: element('section', joinCSS(slide, visualCSS(child.attrs)), [photo,
          ...(child.attrs.caption ? [element('p', 'font-size:13px;line-height:1.5;text-indent:0;text-align:center;margin:6px 0 0;overflow-wrap:anywhere', ['$caption'])] : [])]) };
      });
    } else if (type === 'photoGroup') {
      const columns = photoLayout(a.layout).rows.flatMap(n => Array(n).fill(n));
      tree = element('section', 'display:block;width:100%;font-size:0;line-height:0;margin:16px 0;text-align:left;text-indent:0;letter-spacing:0', ['$children']);
      inside = children.map((child, i) => {
        const cols = columns[i], ratio = cols === 1 ? '16 / 9' : cols === 3 ? '1 / 1' : '4 / 3';
        const photo = element('img', `display:block;width:${child.attrs.scale ?? 100}%;aspect-ratio:${ratio};object-fit:cover;object-position:${child.attrs.cropX ?? 50}% ${child.attrs.cropY ?? 50}%;margin:0 auto;height:auto`, [], { src: '$image' });
        return { node: child, inside: [], templateId: template.id, tree: element('section', joinCSS(`display:inline-block;box-sizing:border-box;vertical-align:top;width:${100 / cols}%;padding:3px`, visualCSS(child.attrs)), [photo,
          ...(child.attrs.caption ? [element('p', fallbackTokens.caption + 'line-height:1.5;margin:4px 0;', ['$caption'])] : [])]) };
      });
    } else if (type === 'blockquote' || type === 'card') {
      const kind = type === 'blockquote' ? 'quote' : 'card';
      const childContext = kind === 'card' && (context === 'quote' || context === 'quotedCard') ? 'quotedCard' : kind;
      const [outer, perChild] = t.containers[kind];
      tree = outer;
      inside = sequence(children, childContext, { wrapper: perChild });
    } else if (listTypes[type]) {
      tree = role[listTypes[type]];
      inside = sequence(children, context, { list: { type: listTypes[type], start: a.start ?? 1 } });
    } else if (type === 'listItem') {
      itemNumber = list.start + list.index;
      tree = mapTree(role[`${list.type}Item${last ? 'Last' : ''}`], item => isTextSlot(item)
        ? element('section', item[1], ['$children'], { ...item[3], 'data-list-content': '' }) : item);
      inside = children.map((child, index) => plan(child, context, index === children.length - 1, null, { first: index === 0 }));
    } else if (type === 'image') {
      // The caption sits outside the image's scaling context.
      const image = scaledImage(role.image, a.scale);
      tree = a.caption ? element('section', '', [image, element('p', joinCSS(fallbackTokens.caption, blocks.caption), ['$caption'])]) : image;
    } else if (type === 'horizontalRule') tree = role.divider;
    else if (type === 'codeBlock') tree = element('pre', joinCSS(fallbackTokens.codeBlock, blocks.codeBlock), [element('code', joinCSS(codeBlockInnerStyle, blocks.codeBlockInner), ['$text'])]);
    else if (type === 'decoration') tree = element('section', 'text-align:center;margin:20px 0;', [element('img', decorationImageStyle, [], { src: 'builtin:butterfly', 'aria-hidden': 'true' })], { 'data-decorative': 'true' });
    else if (type === 'table') { tree = element('table', joinCSS(tableStyles.table, blocks.table), [element('tbody', '', ['$children'])]); inside = sequence(children, context); }
    else if (type === 'tableRow') { tree = element('tr', '', ['$children']); inside = sequence(children, context); }
    else if (type === 'tableCell' || type === 'tableHeader') {
      const header = type === 'tableHeader';
      tree = element(header ? 'th' : 'td', joinCSS(tableStyles.cell, blocks.tableCell, header && (blocks.tableHeader ?? tableStyles.header), cellAlignment(a.align)), ['$text'], header ? { scope: 'col' } : {});
    } else throw new Error(`无迁入模板样式的节点: ${type}`);
    const [tag, css, parts, attributes] = tree;
    tree = element(tag, joinCSS(css, visualCSS(a)), parts, attributes);
    // A host can reset table width and margins. Keep the optional inset off
    // the table itself so full-width siblings need no negative margins.
    if (type === 'table' && blocks.tableFrame) tree = element('section', blocks.tableFrame, [tree]);
    if (wrapper) tree = swapSlot(wrapper, '$children', tree);
    return { node, tree, inside, number, itemNumber, templateId: template.id, themeId: template.themeId };
  }
  // The parent's last index is significant; partitioning into panels does not reset it.
  return { template, doc, children: sequence(doc.content || [], 'main', { topLevel: true }) };
}

export function resolveTree(tree, spec, resolveImage) {
  if (typeof tree === 'string') {
    if (tree === '$itemNumber') return String(spec.itemNumber);
    if (tree === '$itemRoman') return romanNumeral(spec.itemNumber);
    if (tree.startsWith('$chapterNumber:')) return String(spec.number).padStart(Number(tree.split(':')[1]), '0');
    if (tree === '$caption') return spec.node.attrs.caption;
    return tree;
  }
  const [tag, rawStyle, children, attributes] = tree;
  const ref = role => resolveImage(renderAssetRef(spec.templateId, role, spec.themeId));
  const style = rawStyle.replace(/@asset:([a-zA-Z\d]+)/g, (_value, role) => ref(role));
  const attrs = { ...attributes };
  if (tag === 'img') {
    const role = attrs.src;
    attrs.alt = role === '$image' ? spec.node.attrs.alt || '' : '';
    attrs.src = role === '$image' ? resolveImage(spec.node.attrs.src) : role.startsWith('@asset:') ? ref(role.slice(7)) : resolveImage(role);
    attrs['data-src'] = attrs.src;
  }
  return element(tag, style, children.map(child => resolveTree(child, spec, resolveImage)), attrs);
}