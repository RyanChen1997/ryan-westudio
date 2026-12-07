import { featureMastheads, mastheadProfiles } from '../../templates/mastheads.mjs';

const serif = 'Georgia,"Songti SC","Noto Serif CJK SC",serif';

// Art direction controls rhythm and the small ornament, not alignment. A left
// axis is an individual preset decision (e.g. the approved blue-sequence),
// never inferred from a report label or from a left-aligned chapter heading.
const directions = {
  letter:     { size:32, weight:620, tracking:'.045em', leading:1.48, serif:true,  top:40, bottom:22, gap:28, rule:[26,1,'bottom'] },
  folio:      { size:34, weight:620, tracking:'.065em', leading:1.46, serif:true,  top:52, bottom:28, gap:34, rule:[30,1,'top 22px'] },
  ceremony:   { size:35, weight:750, tracking:'.055em', leading:1.42, serif:true,  top:49, bottom:26, gap:32, rule:[38,3,'bottom'] },
  invitation: { size:32, weight:700, tracking:'.04em',  leading:1.4,  serif:false, top:42, bottom:24, gap:28, rule:[20,4,'top 18px'] },
  report:     { size:34, weight:760, tracking:'.01em',  leading:1.32, serif:false, top:40, bottom:24, gap:30, rule:[46,2,'top 17px'] },
  poster:     { size:36, weight:850, tracking:'-.015em',leading:1.26, serif:false, top:44, bottom:26, gap:32, rule:[52,5,'bottom'] },
};

function centeredRecipe([kind, ink, accent], paper, margin) {
  const d = directions[kind], [width, height, position] = d.rule;
  return {
    paper: `background-color:${paper};background-image:linear-gradient(${accent},${accent});background-size:${width}px ${height}px;background-position:center ${position};background-repeat:no-repeat;`,
    inset: Math.max(18, margin), top: d.top, bottom: d.bottom, serif: d.serif,
    title: `color:${ink};text-align:center;font-size:${d.size}px;font-weight:${d.weight};letter-spacing:${d.tracking};line-height:${d.leading};margin:0 auto;`,
    subtitle: `color:${ink};text-align:center;font-size:14px;letter-spacing:.08em;margin:12px 0 0;`,
    quote: `color:${ink};text-align:left;max-width:26em;margin:${d.gap}px auto 0;line-height:1.9;`,
  };
}

export function mastheadStyles(template, pageMargin) {
  const props = Object.fromEntries(template.tokens.outer.split(';').map(s => s.trim().split(/:(.*)/s).slice(0, 2)));
  const family = props['font-family'] || 'sans-serif';
  const paper = props['background-color'] || 'var(--weui-BG-1,#ffffff)';
  const profile = mastheadProfiles[template.id];
  if (!profile) {
    // Keep existing personal presets unchanged; this pass is built-ins only.
    const ink = props.color || '#333333', edge = pageMargin ?? template.layout.pageMargin;
    const base = `margin:0;text-indent:0;color:${ink};text-align:center;`;
    return {
      masthead: `display:block;box-sizing:border-box;width:100%;overflow-wrap:anywhere;background-color:${paper};padding:24px ${edge}px 18px;font-family:${family};`,
      mastTitle: `${base}font-family:${serif};font-size:24px;font-weight:650;line-height:1.45;letter-spacing:.06em;text-wrap:balance;`,
      mastSubtitle: `${base}margin-top:7px;font-family:${family};font-size:15px;font-weight:500;line-height:1.65;letter-spacing:.04em;`,
      mastQuote: `${base}border-left:2px solid ${ink};padding-left:12px;margin:14px 0 0;text-align:left;font-family:${serif};font-size:15px;font-weight:400;line-height:1.85;letter-spacing:.02em;`,
    };
  }
  const feature = featureMastheads[template.id] ?? centeredRecipe(profile, paper, template.layout.pageMargin);
  const face = feature.serif ? serif : family;
  // keep-all prefers a punctuation boundary; anywhere still wraps a long
  // unpunctuated title. No hard breaks or duplicated text in the document.
  return {
    masthead: `display:block;box-sizing:border-box;width:100%;overflow-wrap:anywhere;${feature.paper}padding:${feature.top}px ${pageMargin ?? feature.inset}px ${feature.bottom}px;font-family:${family};`,
    mastTitle: `max-width:10.8em;text-indent:0;font-family:${face};word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;${feature.title}`,
    mastSubtitle: `text-indent:0;font-family:${family};font-weight:500;line-height:1.65;${feature.subtitle}`,
    mastQuote: `text-indent:0;font-family:${face};font-size:15px;font-weight:400;letter-spacing:.02em;${feature.quote}`,
  };
}
