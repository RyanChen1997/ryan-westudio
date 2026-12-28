import { colorThemes, mix, validateColorTheme } from './color-themes.mjs';
import { mastheadProfiles } from './mastheads.mjs';

// Artwork is a separate fluid strip. A tall title or a missing subheading
// changes only the type area, never stretches the drawing or covers the text.
const compositions = {
  spray:    { height:136, above:true, serif:true, size:33 },
  blossom:  { height:154, above:true, serif:true, size:33 },
  ridge:    { height:186, serif:true, size:35 },
  moon:     { height:192, dark:true, serif:true, size:35 },
  orbit:    { height:178, dark:true, size:34 },
  stars:    { height:128, above:true, size:33 },
  horizon:  { height:196, dark:true, size:36 },
  prism:    { height:144, size:36 },
  tide:     { height:154, size:34 },
  silk:     { height:186, dark:true, serif:true, size:35 },
  press:    { height:98, above:true, size:36 },
  lotus:    { height:140, above:true, serif:true, size:34 },
  scroll:   { height:138, above:true, serif:true, size:35 },
  deco:     { height:138, above:true, dark:true, serif:true, size:35 },
  gallery:  { height:166, above:true, serif:true, size:34 },
  confetti: { height:160, above:true, size:33 },
  // These two presets already have oversized lead artwork in the body.
  papers:   { height:94, above:true, size:34 },
  arc:      { height:86, above:true, size:33 },
};
export function mastheadDesign(id, themeId = null) {
  const profile = mastheadProfiles[id];
  if (!profile) return null;
  validateColorTheme(id, themeId);
  const { main, detail, ink, darkPaper } = colorThemes(id).find(p => p.id === themeId);
  const { art } = profile;
  const style = compositions[art];
  const dark = style.dark || id === 'wycombe-picnic';
  const solid = id === 'wycombe-picnic';
  const paper = dark ? darkPaper ?? (solid ? main : mix(ink,main,.38)) : mix('#ffffff',main,.045);
  return { ...style, art, dark, paper, main, detail, ink:dark ? '#fffaf3' : ink };
}
