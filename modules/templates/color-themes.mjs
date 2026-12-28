import { mastheadProfiles } from './mastheads.mjs';
import { templates } from './registry.mjs';

// Curated pairs: the second pigment keeps e.g. gold trim distinct from blue ink.
const palette = (id, name, main, detail, ink) => ({ id, name, main, detail, ink });
const palettes = [
  palette('blue','钴蓝','#1438d5','#63c2ec','#101e55'),
  palette('pine','松青','#087260','#d8a64a','#0c3932'),
  palette('red','朱砂','#b12e26','#d89448','#5b1d17'),
  palette('iris','鸢紫','#7240ad','#dd86ab','#39204f'),
  palette('clay','陶橙','#b84e20','#efa841','#5a2917'),
  palette('plum','莓粉','#ac3961','#ed9966','#581d3b'),
  palette('lake','湖蓝','#087c96','#e5b347','#0a4150'),
  palette('honey','蜜橘','#cf6924','#62ab90','#6e391c'),
  palette('lapis','靛金','#234e93','#dfb76b','#102856'),
  palette('jade','黛绿','#156352','#d4b36c','#0c342e'),
  palette('wine','绛红','#901e3e','#ebc581','#470e21'),
];
// Keep bright orange and yellow for the illustration and picker's swatch.
// White numerals and light-on-dark mastheads need a deeper shade.
const orange = {
  ...palette('orange','橙黄','#f68408','#ffcf32','#753006'),
  heading: '#aa4900', darkPaper: '#602704', check: '#542100',
};
const choices = new Map(templates.map(({ id, themes }) => {
  const profile = mastheadProfiles[id];
  // Retain the exact theme IDs and colors when promoting an existing preset.
  if (themes) return [id, themes.map(theme => ({
    ...theme,
    ink: theme.colors?.[profile.ink] ?? profile.ink,
    paper: theme.colors?.[profile.paper] ?? profile.paper,
  }))];
  return [id, [
    palette(null, '原色', profile.main, profile.detail, profile.ink),
    ...profile.variants.map(key => palettes.find(p => p.id === key)),
    orange,
  ]];
}));
export const colorThemes = id => choices.get(id) ?? [];
export function validateColorTheme(templateId, themeId) {
  if (themeId !== null && !colorThemes(templateId).some(p => p.id === themeId)) throw new Error('当前模板不支持该主题色');
}
const rgb = hex => hex.slice(1).match(/../g).map(h => parseInt(h,16));
const byte = n => Math.round(n).toString(16).padStart(2,'0');
const hex = channels => '#' + channels.map(byte).join('');
export function mix(a, b, ratio) {
  const target = rgb(b);
  return hex(rgb(a).map((n,i) => n + (target[i] - n) * ratio));
}

const linear = Array.from({length:256}, (_,i) => {
  const x = i / 255;
  return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
});
const encode = n => Math.round(255 * (n <= .0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - .055));
const light = ([r,g,b]) => .2126 * r + .7152 * g + .0722 * b;
const hue = (r,g,b) => Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b);
const distance = (a,b) => 1 - Math.cos(a-b);

// Remap template pigments in linear RGB, preserving relative luminance and
// alpha. The same lookup shades CSS and registered ornament pixels. No article
// content, photo, user style, manual mark or asset reference is transformed.
export function pigmentMapper(id, themeId) {
  validateColorTheme(id, themeId);
  const profile = mastheadProfiles[id], theme = colorThemes(id).find(p => p.id === themeId);
  if (theme?.colors) {
    // Explicit substitutions preserve the designer's contrast, neutral tones
    // and alpha. A single lookup also avoids cascading A -> B -> C mappings.
    const replacements = new Map(Object.entries(theme?.colors ?? {}).map(([from,to]) =>
      [parseInt(from.slice(1), 16), rgb(to)]));
    return (r,g,b) => replacements.get((r << 16) | (g << 8) | b) ?? [r,g,b];
  }
  const primary = hue(...rgb(profile.main)), secondary = hue(...rgb(profile.detail));
  const mono = id === 'ink-chapter' || id === 'spring-art-guide';
  const inks = [theme.main,theme.detail].map(color => {
    const target = rgb(color).map(n => linear[n]);
    return { target, y:light(target) };
  });
  const cache = new Map();
  return (r,g,b) => {
    const key = (r << 16) | (g << 8) | b;
    if (cache.has(key)) return cache.get(key);
    if (!mono && r === g && g === b) return [r,g,b];
    if (id === 'ink-chapter' && r === 25 && g === 25 && b === 25) return rgb(mix('#191919',theme.ink,.18));
    const source = [linear[r],linear[g],linear[b]], y = light(source);
    const angle = hue(r,g,b);
    const trim = distance(primary,secondary) > .35 && distance(angle,secondary) + .18 < distance(angle,primary);
    const {target, y:level} = inks[trim ? 1 : 0];
    const range = Math.max(r,g,b) - Math.min(r,g,b);
    // Keep near-neutral body type neutral. Light paper tints can carry full
    // hue with only a few distinct channel values.
    const strength = mono && !range && r < 130 ? .96 : Math.min(1,range / (y > .68 ? 10 : 64));
    const result = source.map((v,i) => {
      const tint = y < level ? target[i] * y / level : 1 - (1-target[i]) * (1-y) / (1-level);
      return encode(v + (tint-v) * strength);
    });
    // Pure black in the monochrome presets needs a visible ink substitution.
    if (mono && r === 0 && g === 0 && b === 0) return rgb(theme.ink);
    if (cache.size < 8192) cache.set(key, result);
    return result;
  };
}

const cache = new WeakMap();
export function themedTemplate(template, themeId = null) {
  if (themeId === null) return template;
  validateColorTheme(template.id, themeId);
  if (!cache.has(template)) cache.set(template,new Map());
  const variants = cache.get(template);
  if (variants.has(themeId)) return variants.get(themeId);
  const map = pigmentMapper(template.id, themeId);
  const theme = colorThemes(template.id).find(p => p.id === themeId);
  const css = s => s.replace(/#([a-f\d]{6}|[a-f\d]{3})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi,
    (match, digits, r, g, b) => {
      if (digits) {
        if (template.id === 'blue-sequence') {
          if (match === '#1438d5') return theme.heading ?? theme.main;
          if (match === '#273044') return mix('#2b3039', theme.ink, .16);
          if (match === '#f3f5f9' || match === '#f6f7f8') return mix('#ffffff', theme.main, .055);
        }
        return hex(map(...rgb('#' + (digits.length === 3 ? digits.replace(/./g,'$&$&') : digits))));
      }
      return match.slice(0,match.indexOf('(')+1) + map(+r,+g,+b).join(',');
    });
  function recolor(value) {
    if (typeof value === 'string') return css(value);
    if (Array.isArray(value)) {
      // An element's children can contain literal '#rrggbb' labels.
      // Style only its CSS field, never the slot, label or asset reference.
      if (template.themes && typeof value[0] === 'string' && typeof value[1] === 'string') {
        const [tag, style, children, attrs] = value;
        return children ? [tag, css(style), children.map(c => typeof c === 'string' ? c : recolor(c)), attrs] : [tag, css(style)];
      }
      return value.map(recolor);
    }
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,recolor(v)]));
    return value;
  }
  const result = { ...template, themeId, layout:recolor(template.layout), tokens:recolor(template.tokens) };
  variants.set(themeId, result);
  return result;
}
