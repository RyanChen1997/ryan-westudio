import { mastheadDesign } from '../../templates/masthead-design.mjs';
import { mix } from '../../templates/color-themes.mjs';

const serif = 'Georgia,"Songti SC","Noto Serif CJK SC",serif';

export function mastheadStyles(template, pageMargin) {
  const props = Object.fromEntries(template.tokens.outer.split(';').map(s => s.trim().split(/:(.*)/s).slice(0, 2)));
  const family = props['font-family'] || 'sans-serif';
  const profile = mastheadDesign(template.id, template.themeId);
  const { art, ink, main, detail, above, size, height, dark } = profile;
  const face = profile.serif ? serif : family;
  const edge = pageMargin ?? Math.max(20, template.layout.pageMargin);
  const left = template.id === 'blue-sequence';
  const align = left ? 'left' : 'center';
  const accent = dark ? mix(detail,'#ffffff',.67) : mix(ink,main,.27);
  const line = mix(profile.paper, dark ? detail : main, dark ? .7 : .35);
  const ground = dark ? profile.paper : `var(--weui-BG-1,${profile.paper})`;
  const weight = profile.serif ? 680 : 820;
  // Borders, underlines and the headline remain editable even if images are blocked.
  let frame = '', title = '', subtitle = '', top = above ? 10 : 44, bottom = above ? 35 : 8;
  switch (art) {
    case 'horizon': case 'orbit': case 'silk': case 'moon':
      frame = `background-image:linear-gradient(165deg,${main}80,transparent 72%);`;
      title = `text-shadow:0 2px 7px ${profile.paper};`;
      subtitle = 'letter-spacing:.16em;';
      break;
    case 'deco': case 'lotus': case 'scroll':
      frame = `border-top:3px double ${line};border-bottom:3px double ${line};`;
      title = 'letter-spacing:.075em;';
      subtitle = `display:table;padding:5px 14px;border-top:1px solid ${line};border-bottom:1px solid ${line};`;
      break;
    case 'prism':
      frame = `border-top:6px solid ${main};background-image:linear-gradient(118deg,transparent 71%,${main}0c 71%,${main}0c 84%,transparent 84%);`;
      title = 'letter-spacing:-.025em;';
      subtitle = `border-left:3px solid ${main};padding-left:10px;display:table;`;
      top = 34;
      break;
    case 'press':
      title = `display:table;border-top:3px solid ${ink};border-bottom:1px solid ${ink};padding:10px 0;`;
      frame = `border-bottom:1px solid ${line};`;
      break;
    case 'arc':
      title = 'letter-spacing:.08em;';
      bottom = 12;
      break;
    case 'papers':
      title = `display:table;padding:6px 12px;border:2px solid ${ink};background-color:var(--weui-BG-2,#fff);box-shadow:5px 5px 0 ${detail};`;
      break;
    case 'confetti': case 'stars':
      title = `display:table;background-image:linear-gradient(${detail}65,${detail}65);background-position:left 92%;background-size:100% .28em;background-repeat:no-repeat;`;
      break;
    case 'gallery':
      title = 'letter-spacing:.09em;';
      subtitle = `display:table;padding-top:7px;border-top:1px solid ${accent};`;
      break;
    case 'tide': case 'ridge':
      frame = `background-image:linear-gradient(180deg,${main}0c,transparent 75%);`;
      subtitle = 'letter-spacing:.15em;';
      break;
    case 'spray': case 'blossom':
      subtitle = `display:table;padding:3px 14px;border-radius:20px;background-color:${main}17;`;
      break;
  }
  const margin = left ? '0' : '0 auto';
  return {
    above,
    frame: `display:block;box-sizing:border-box;width:100%;font-family:${family};font-size:14px;line-height:1.5;font-weight:400;color:${ink};background-color:${ground};${frame}`,
    art: `display:block;width:100%;max-width:100%;aspect-ratio:780 / ${height};height:auto;margin:0;padding:0;border:none;`,
    masthead: `display:block;box-sizing:border-box;width:100%;overflow-wrap:anywhere;padding:${top}px ${edge}px ${bottom}px;font-family:${family};`,
    mastTitle: `box-sizing:border-box;max-width:min(100%,10.8em);text-indent:0;font-family:${face};word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;margin:${margin};color:${ink};text-align:${align};font-size:${size}px;font-weight:${weight};line-height:${profile.serif ? 1.43 : 1.32};letter-spacing:${profile.serif ? '.045em' : '.01em'};${title}`,
    mastSubtitle: `box-sizing:border-box;max-width:100%;text-indent:0;font-family:${family};font-size:14px;font-weight:550;line-height:1.65;letter-spacing:.07em;color:${accent};margin:${margin};margin-top:14px;text-align:${align};${subtitle}`,
    mastQuote: `box-sizing:border-box;max-width:26em;text-indent:0;text-align:left;font-family:${face};font-size:15px;font-weight:400;line-height:1.9;letter-spacing:.02em;color:${ink};margin:${margin};margin-top:28px;padding:3px 0 3px 13px;border-left:2px solid ${line};`,
  };
}
