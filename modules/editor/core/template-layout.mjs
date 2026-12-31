import { Extension, Node } from '@tiptap/core';
import { NodeRange } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { getTemplate } from '../../templates/registry.mjs';
import { arrangePanels, isLayoutContainer } from '../render/panels.mjs';
import { liveImage, presentation, resolveTree } from '../render/paiban-design.mjs';

export const DesignPanel = Node.create({
  name: 'designPanel', content: 'block+', selectable: false,
  // A saved layout panel is transparent to clipboard parsing and has no editor-facing identity.
  renderHTML: () => ['section', 0],
});

export const ArticleRun = Node.create({
  name: 'articleRun', content: '(block | designPanel)+', selectable: false,
  renderHTML: () => ['section', 0],
});

function reconcilePanels(state) {
  // Compare only layout and heading levels, never serialize paragraph text on each keystroke.
  function outline(parent) {
    const items = [];
    parent.forEach(n => items.push(isLayoutContainer(n.type.name)
      ? { type: n.type.name, content: outline(n) } : { type: n.type.name, attrs: n.attrs }));
    return items;
  }
  const content = outline(state.doc);
  const desired = arrangePanels({ content }, getTemplate(state.doc.attrs.templateId).layout).content;
  const shape = items => items.map(n => isLayoutContainer(n.type) ? [n.type, shape(n.content)] : n.type);
  if (JSON.stringify(shape(content)) === JSON.stringify(shape(desired))) return null;
  const tr = state.tr;
  // Lift only presentation wrappers, then rewrap from the end. All steps map selections and undo.
  for (const type of ['articleRun','designPanel']) {
    const wrappers = [];
    tr.doc.forEach((n, pos) => { if (n.type.name === type) wrappers.push([pos, n.nodeSize]); });
    for (const [pos, size] of wrappers.reverse()) tr.lift(new NodeRange(tr.doc.resolve(pos + 1), tr.doc.resolve(pos + size - 1), 1), 0);
  }
  function wrap(items, type) {
    const positions = []; tr.doc.forEach((_n, pos) => positions.push(pos)); positions.push(tr.doc.content.size);
    let end = positions.length - 1;
    for (const item of [...items].reverse()) {
      const start = end - (item.type === type ? item.content.length : 1);
      if (item.type === type) tr.wrap(new NodeRange(tr.doc.resolve(positions[start]), tr.doc.resolve(positions[end]), 0), [{ type: state.schema.nodes[type] }]);
      end = start;
    }
  }
  wrap(desired.flatMap(n => n.type === 'articleRun' ? n.content : [n]), 'designPanel');
  wrap(desired, 'articleRun');
  return tr;
}

const layoutKey = new PluginKey('articleTemplatePresentation');
function decorations(doc) {
  const design = presentation(doc.toJSON(), { arrange: false });
  const descriptors = [];
  function children(container, start, plans) {
    container.forEach((node, offset, index) => {
      const current = plans[index], pos = start + offset;
      descriptors.push(Decoration.node(pos, pos + node.nodeSize, {}, { articlePresentation: current }));
      if (current.inside.length) children(node, pos + 1, current.inside);
    });
  }
  children(doc, 0, design.children);
  return DecorationSet.create(doc, descriptors);
}

export const TemplateLayout = Extension.create({
  name: 'templateLayout',
  addProseMirrorPlugins() {
    return [new Plugin({
      key: layoutKey,
      state: { init: (_config, state) => decorations(state.doc), apply: (tr, previous) => tr.docChanged ? decorations(tr.doc) : previous },
      props: { decorations: state => layoutKey.getState(state) },
      appendTransaction: (transactions, _old, state) => transactions.some(tr => tr.docChanged) ? reconcilePanels(state) : null,
    })];
  },
});

function importedNodeView(node, _view, _getPos, descriptors) {
  const design = descriptors.find(d => d.spec.articlePresentation)?.spec.articlePresentation;
  if (!design) return undefined;
  const tree = resolveTree(design.tree, design, liveImage);
  let contentDOM;
  const mount = data => {
    if (typeof data === 'string') return document.createTextNode(data);
    const [tag, style, children, attrs] = data;
    const el = document.createElement(tag);
    if (style) el.setAttribute('style', style);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    for (const child of children) {
      if (child === '$text' || child === '$children') contentDOM = el;
      else {
        const member = mount(child);
        if (member instanceof HTMLElement) member.contentEditable = 'false';
        el.append(member);
      }
    }
    return el;
  };
  const dom = mount(tree);
  // Heading mark styles target only the editable text hole, never sibling ornaments.
  if (node.type.name === 'heading' && contentDOM) contentDOM.dataset.headingContent = '';
  // Only sibling ornaments are noneditable. Ancestors of the content hole must inherit editability.
  for (let ancestor = contentDOM; ancestor && ancestor !== dom; ancestor = ancestor.parentElement) ancestor.removeAttribute('contenteditable');
  if (node.attrs.id) dom.dataset.nodeId = node.attrs.id;
  dom.dataset.articleNode = node.type.name;
  // A portal beside the editable track keeps buttons out of its contentDOM and serializer.
  let tools;
  if (node.type.name === 'photoGroup' && node.attrs.layout === 'swipe') {
    dom.dataset.swipeGallery = '';
    contentDOM.tabIndex = 0;
    tools = document.createElement('section');
    tools.dataset.blockUi = '';
    tools.contentEditable = 'false';
    dom.append(tools);
  }
  const signature = JSON.stringify(tree);
  return {
    dom, contentDOM,
    stopEvent(event) { return !!tools?.contains(event.target); },
    update(current, nextDescriptors) {
      if (current.type !== node.type || current.attrs.id !== node.attrs.id) return false;
      const next = nextDescriptors.find(d => d.spec.articlePresentation)?.spec.articlePresentation;
      return !!next && signature === JSON.stringify(resolveTree(next.tree, next, liveImage));
    },
    ignoreMutation(record) {
      // Temporarily disabling scroll snap for a mouse drag is not an edit.
      if (tools && record.target === contentDOM && record.type === 'attributes' && record.attributeName === 'style') return true;
      return record.type !== 'selection' && (!contentDOM || !contentDOM.contains(record.target));
    },
  };
}

const importedNodeViews = Object.fromEntries([
  'masthead', 'mastTitle', 'mastSubtitle', 'mastQuote', 'articleRun', 'designPanel', 'paragraph', 'heading', 'blockquote', 'card', 'orderedList', 'bulletList', 'listItem',
  'image', 'photoGroup', 'horizontalRule', 'codeBlock', 'table', 'tableRow', 'tableHeader', 'tableCell', 'decoration',
].map(name => [name, importedNodeView]));

// Direct view plugins survive React EditorContent's createNodeViews() remount.
export const importedViewsPlugin = new Plugin({ props: { nodeViews: importedNodeViews } });
export { importedNodeView };
