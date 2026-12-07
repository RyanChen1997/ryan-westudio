// Editorial direction, title ink and accent for each built-in design. Keep this
// companion catalog separate from the migrated preset payloads and gallery art.
// The paper and body typeface are inherited from the selected template.
// Three opt-in art directions for the live comparison. Only masthead nodes use
// these recipes; no chapter, body token or gallery preview depends on them.
export const featureMastheads = Object.freeze({
  'cinnabar-chapters': {
    paper: 'background-color:var(--weui-BG-1,#fffaf4);background-image:linear-gradient(#ad2230,#ad2230);background-size:38px 3px;background-repeat:no-repeat;background-position:center bottom;',
    inset: 20, top: 49, bottom: 26,
    title: 'color:#781d25;text-align:center;font-size:34px;font-weight:750;letter-spacing:.055em;line-height:1.42;margin:0 auto;',
    subtitle: 'color:#775459;text-align:center;font-size:14px;letter-spacing:.12em;margin:13px 0 0;',
    quote: 'color:#544749;text-align:left;max-width:25em;margin:30px auto 0;line-height:1.95;',
    serif: true,
  },
  'blue-sequence': {
    paper: 'background-color:var(--weui-BG-1,#f6f8ff);border-top:7px solid #1438d5;',
    inset: 22, top: 34, bottom: 26,
    title: 'color:#101e55;text-align:left;font-size:36px;font-weight:850;letter-spacing:-.025em;line-height:1.24;margin:0;',
    subtitle: 'color:#2445ac;text-align:left;font-size:14px;font-weight:650;letter-spacing:.04em;margin:14px 0 0;',
    quote: 'color:#39476a;text-align:left;max-width:28em;margin:32px 0 0;padding-top:12px;border-top:1px solid #a5b3e9;line-height:1.8;',
  },
});

export const mastheadProfiles = Object.freeze({
  'apricot-notes': ['letter', '#784426', '#c7956a'],
  'bci-weekly': ['report', '#163e87', '#163e87'],
  'beijing-art-calendar': ['folio', '#236072', '#afd1e4'],
  'blue-sequence': ['report', '#192d77', '#1438d5'],
  'ceramic-exhibition': ['folio', '#1e4149', '#87b2bc'],
  'cinnabar-chapters': ['ceremony', '#961929', '#c30219'],
  'coffee-dialogue': ['letter', '#2e6559', '#478779'],
  'cosmos-story': ['folio', '#57191d', '#78111b'],
  'cyan-report': ['poster', '#202020', '#64cff9'],
  'moonlit-copybook': ['folio', '#544426', '#d6a841'],
  'palace-guide': ['ceremony', '#64502a', '#b2841e'],
  'pingshan-blue-gold': ['ceremony', '#254764', '#ba9c60'],
  'sakura-campus': ['invitation', '#8d4566', '#ff85b0'],
  'spring-art-guide': ['folio', '#161616', '#888888'],
  'wycombe-picnic': ['invitation', '#eaf5fa', '#a8cedb'],
  'xiaomi-keynote': ['poster', '#161616', '#ff6827'],
  'seneasy-lilac-notes': ['letter', '#683582', '#ae90cb'],
  'seneasy-blue-rule': ['report', '#305481', '#3c70c6'],
  'violet-field-notes': ['report', '#442e61', '#8663aa'],
  'amber-festival': ['ceremony', '#854318', '#eb9a4a'],
  'blue-swatches': ['poster', '#123f69', '#4b87b6'],
  'pine-orange-poster': ['poster', '#183b30', '#e49142'],
  'ink-chapter': ['report', '#191919', '#333333'],
});
