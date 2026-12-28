// Each built-in chooses a composition, ink, primary and companion pigments.
// These are independent of the article's text, section numbering and photos.
const profile = (art, ink, main, detail, variants) => ({
  art, ink: '#' + ink, main: '#' + main, detail: '#' + detail, variants,
});
const cool = ['pine', 'red', 'iris'];
const warm = ['pine', 'blue', 'plum'];
const green = ['blue', 'clay', 'iris'];
const floral = ['lake', 'plum', 'honey'];
const gilded = ['lapis', 'jade', 'wine'];
export const mastheadProfiles = Object.freeze({
  'apricot-notes':        profile('spray', '784426','c78354','ecc881',floral),
  'bci-weekly':           profile('orbit', '163e87','245ac3','53cbe4',cool),
  'beijing-art-calendar': profile('gallery','236072','31859b','edb151',warm),
  'blue-sequence':        profile('prism','101e55','1438d5','70c4fe',cool),
  'ceramic-exhibition':   profile('ridge','1e4149','63988e','bdb281',warm),
  'cinnabar-chapters':    profile('scroll','781d25','c30219','cfa35e',gilded),
  'coffee-dialogue':      profile('spray','2e6559','478779','c9905f',green),
  'cosmos-story':         profile('orbit','57191d','78111b','dfaa76',gilded),
  'cyan-report':          profile('horizon','0c4569','2699ce','a5fafa',cool),
  'moonlit-copybook':     profile('ridge','544426','b48d4d','efb13a',gilded),
  'palace-guide':         profile('lotus','64502a','a07b3f','cb633c',gilded),
  'pingshan-blue-gold':   profile('deco','17375b','2259ac','e9b84f',['jade','wine','iris']),
  'sakura-campus':        profile('blossom','8d4566','d56e9a','f6ba63',floral),
  'spring-art-guide':     profile('gallery','161616','2d3033','e4b670',warm),
  'wycombe-picnic':       profile('confetti','eaf5fa','002552','ffcf57',['jade','wine','iris']),
  'xiaomi-keynote':       profile('prism','261a17','ff6827','ffc440',warm),
  'seneasy-lilac-notes':  profile('blossom','683582','9767c4','ef9ead',warm),
  'seneasy-blue-rule':    profile('tide','305481','3c70c6','57adbc',cool),
  'violet-field-notes':   profile('stars','442e61','8663aa','d8a6bf',warm),
  'amber-festival':       profile('silk','854318','b76528','ffdc93',gilded),
  'blue-swatches':        profile('papers','123f69','2b83bf','53cace',cool),
  'pine-orange-poster':   profile('arc','183b30','305646','ff9227',green),
  'ink-chapter':          profile('press','191919','333333','989898',warm),
  'grass-vinyl':          profile('moon','25482e','25482e','b2cf87',[]),
});
