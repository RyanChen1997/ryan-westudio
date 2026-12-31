// Row lengths describe both the picker diagram and the published reading order.
export const photoLayouts = [
  { id: 'single', name: '单图 · 原幅', rows: [1] },
  { id: 'pair', name: '双图 · 并排', rows: [2] },
  { id: 'sequence', name: '三图 · 连拍', rows: [3] },
  { id: 'feature', name: '三图 · 上一下二', rows: [1, 2] },
  { id: 'contact', name: '四图 · 四宫格', rows: [2, 2] },
  { id: 'swipe', name: '多图 · 左右滑动', variable: true },
];
export const photoLayout = id => photoLayouts.find(item => item.id === id);
export const photoCount = layout => layout.rows?.reduce((sum, n) => sum + n, 0);
export const matchesPhotoCount = (layout, count) => layout && layout.id !== 'single' &&
  (layout.variable ? count > 0 : count === photoCount(layout));
export function validPhotoGroup(node) {
  const layout = photoLayout(node.attrs.layout);
  if (!matchesPhotoCount(layout, node.childCount)) return false;
  let valid = true;
  node.forEach(image => { if (!/^asset:[a-f0-9]{64}$/.test(image.attrs.src)) valid = false; });
  return valid;
}
