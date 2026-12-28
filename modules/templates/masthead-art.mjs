// Original ornamental strips. Rasterize on the server only; neither SVG nor
// user-supplied strings enter the article. All coordinates use a 780px canvas.
import { Resvg } from '@resvg/resvg-js';
import { mix } from './color-themes.mjs';
import { mastheadDesign } from './masthead-design.mjs';

const repeat = (count, draw) => Array.from({length:count},(_,i) => draw(i)).join('');
const group = (transform, body) => `<g transform="${transform}">${body}</g>`;
const mirror = body => body + group('translate(780 0) scale(-1 1)',body);
const path = (d,fill,opacity=1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
const stroke = (d,color,width=1,opacity=1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`;
const disk = (x,y,r,fill,opacity=1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${opacity}"/>`;
const ring = (x,y,r,color,width=1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const star = (x,y,r,color) => group(`translate(${x} ${y}) scale(${r/10})`,path('M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12',color));
const white = '#ffffff';

function flower(x,y,s,color,center,petals=6,rotation=0) {
  return group(`translate(${x} ${y}) rotate(${rotation}) scale(${s})`,
    repeat(petals,i => group(`rotate(${i*360/petals})`,
      path('M0 1C-35 -30 -3 -64 8 -39Q25 -25 0 1',color) +
      stroke('M0 -3Q-4 -14 1 -30',white,1.6,.45))) +
    disk(0,0,10,center) + repeat(8,i => group(`rotate(${i*45})`,disk(0,7,1.4,white,.8))));
}
function stem(x,y,rotation,size,color,light,berries) {
  return group(`translate(${x} ${y}) rotate(${rotation}) scale(${size})`,
    stroke('M0 0Q45 -65 4 -171',color,2.2) +
    repeat(7,i => group(`translate(${[13,19,22,21,18,14,9][i]} ${-24-i*20}) scale(${i%2 ? 1 : -1} 1) rotate(${8-i*3})`,
      berries ? stroke('M0 0L24 -22',color,1.5)+disk(24,-22,7,light) :
        path('M0 0Q9 -39 53 -37Q36 1 0 0',i%3 ? color : light) + stroke('M0 0Q19 -17 42 -30',white,1.5,.55))) +
    path('M5 -166Q-21 -182 -9 -211Q17 -190 5 -166',light));
}

function botanicals({art,main,detail,ink}) {
  const leaf = art === 'blossom' ? mix(ink,'#638d68',.75) : main;
  const soft = mix(leaf,white,.32), bright = mix(detail,white,.32);
  if (art === 'spray') return (
    mirror(stroke('M44 55Q200 132 350 75',main,1.5,.65)+stem(322,87,-95,.87,leaf,soft)+
      stem(258,94,-72,.51,detail,bright,true)+flower(260,74,.56,detail,ink,8)+
      disk(118,71,4,main)+star(314,56,8,detail)) +
    flower(390,73,1,main,detail,10) + ring(390,73,56,detail,1.3));
  return (
    mirror(stroke('M-10 92Q100 8 208 62T350 38',leaf,4)+
      stem(60,51,108,.79,leaf,soft)+stem(173,48,95,.69,leaf,detail,true)+
      flower(42,50,1.35,main,detail,8)+flower(142,61,1.04,mix(main,white,.28),ink,5,20)+
      flower(230,90,.64,detail,main,7)+flower(308,54,.36,main,ink,5)+disk(88,127,5,detail))+
    star(390,46,14,detail)+star(363,72,6,main)+star(428,84,8,main));

}

function landscape({art,main,detail,ink,paper,height}) {
  const night = art === 'moon';
  const light = night ? mix(detail,white,.44) : detail;
  const sunX = night ? 504 : 304;
  const ridge = (y,phase,tint) => {
    const curve = repeat(197,i => {
      const x = i * 4 - 2, a = x + phase;
      const off = 24*Math.sin(a/65) + 17*Math.sin(a/34) + 6*Math.cos(a/14) + 2*Math.sin(a/3.5) + Math.sin(a*.97)*2;
      return `${i?'L':'M'}${x} ${Math.round(y+off)}`;
    });
    return path(curve+'V200H-2Z',tint)+stroke(curve,light,1.4,.65);
  };
  const color = n => mix(paper,night ? mix(main,white,.26) : main,n);
  return disk(sunX,79,50,light) + ring(sunX,79,56,light,.9) +
    (night ? repeat(38,i => disk(i*113%780,10+(i*i*37+i*23)%85,1+i%2,white,.65)) :
      stroke('M442 35q11 -3 17 5q9 -12 18 -9M493 53q9 -5 15 2q7 -11 17 -9M462 66q7 -3 11 2q6 -7 11 -6',ink,2)) +
    ridge(107,180,color(.22)) + ridge(127,360,color(.46)) +
    path('M-10 145Q160 115 390 128T790 118V200H0Z','url(#mist)') +
    ridge(152,280,color(.74)) + ridge(180,64,night ? mix(paper,'#000000',.3) : mix(main,ink,.55)) +
    repeat(11,i => stroke(`M0 ${height-14+i*3} Q190 ${height-64+i*4} 370 ${height-12+i*2} T780 ${height-43+i*5}`,light,1,.63));
}

function ribbons({main,detail,ink,art}) {
  const silk = art === 'silk', edge = silk ? detail : main;
  const sweep = i => `M-4 ${35+i*4} C235 ${235-i*2} 416 ${-98+i*10} 790 ${127-i*2.3}`;
  return path('M0 120Q280 -10 490 86T800 10V200H0Z','url(#across)',.26) +
    path(sweep(1)+'V200H-4Z','url(#across)',.68) +
    repeat(28,i => stroke(sweep(i),silk ? detail : white,i%7===0 ? 2 : .85,.8)) +
    path('M-4 74C321 244 498 58 800 119V200H-4Z',silk ? main : mix(main,ink,.16),.91) +
    repeat(12,i => stroke(`M-2 ${104+i*4} C252 ${195+i*4} 493 ${167-i*6} 800 ${63+i*3}`,detail,1.35,.87)) +
    repeat(41,i => disk((i*199)%780,14+(i*31)%89,i%4===0 ? 2.7 : 1.35,edge,.74)) +
    star(584,39,12,edge)+star(177,82,9,detail);
}

function celestial({art,main,detail,paper}) {
  const stars = art === 'stars', light = stars ? main : mix(detail,white,.5);
  const y = stars ? 76 : 146;
  const dots = repeat(56,i => disk((i*181)%780,12+(i*53)%(stars ? 98 : 130),i%3===0 ? 2.3 : 1,light,.78));
  if (stars) return dots + mirror(stroke('M23 40Q157 107 336 80M59 29Q147 84 321 65',main,1.3,.51)+
      star(221,58,13,main)+star(286,87,8,detail)+star(115,68,7,detail)) +
      group('translate(390 75) rotate(45)',path('M0 -53L9 -9L53 0L9 9L0 53L-9 9L-53 0L-9 -9Z',detail)) +
      star(390,75,39,main)+disk(390,75,6,white);
  return dots + disk(390,y,143,'url(#halo)') +
    repeat(5,i => `<ellipse cx="390" cy="${y}" rx="${168+i*56}" ry="${52+i*7}" transform="rotate(${-12+i*5} 390 ${y})" fill="none" stroke="${light}" stroke-width="1.3" opacity=".74"/>`) +
    disk(390,y,85,'url(#orb)') + ring(390,y,90,light,1.4) +
    stroke('M120 134Q315 247 673 93',light,2.5,.8) +
    disk(260,75,11,'url(#orb)')+disk(669,94,17,detail)+star(595,51,11,light)+star(101,78,15,light)+
    path('M0 173Q184 134 335 174T790 165V180H0Z',paper,.48);
}

function horizon({main,detail,paper}) {
  const sky = mix(detail,white,.5);
  return disk(390,165,165,'url(#halo)') +
    mirror(repeat(19,i => stroke(`M390 110L${380-i*i*7} 201`,sky,1.1,.46)) +
      repeat(8,i => stroke(`M390 ${111+i*i*1.6}H0`,sky,1,.46)) +
      repeat(11,i => {
        const x = 36*i, y = 16 + i*8 + (i*27)%49;
        return path(`M${x} ${y}l33 9v180h-33Z`,'url(#fade)',.85) +
          stroke(`M${x} ${y+142}v-142l33 9v107`,sky,1.4,.69) +
          stroke(`M${x+9} ${y+6}v82`,sky,4,.32);
      }) +
      repeat(7,i=> stroke(`M-10 ${48+i*19} L390 110`,white,1.1,.37)) +
      repeat(5,i=> star(44+i*69,24+(i*75)%104,i%2 ? 5 : 9,white))) +
    disk(390,109,75,'url(#halo)') + stroke('M0 196L390 110L780 196',sky,3) +
    path('M0 188L390 110L780 188V196H0Z',paper,.32);
}

function geometry({art,ink,main,detail,paper}) {
  const soft = mix(main,white,.68), pale = mix(detail,white,.5);
  if (art === 'prism') return (
    repeat(10,i => stroke(`M${162+i*28} 144l111 -100`,main,1,.22)) +
    path('M-4 144L190 87L321 144Z',main,.23) +
    path('M0 129L408 73L658 144H0Z','url(#across)') +
    path('M243 144L576 18L790 142L780 154Z',main,.8) +
    path('M576 18L465 151H696Z',ink,.69)+path('M576 18L790 84V158H664Z',detail,.92)+
    path('M472 144L780 9V144Z','url(#across)',.83) +
    stroke('M0 107L329 140L780 23',white,2.5,.88) +
    repeat(55,i => disk(642+i%11*12,23+Math.floor(i/11)*12,1.9,main,.52)));
  if (art === 'arc') return (
    mirror(stroke('M78 68H329M165 58H313',main,2)+disk(316,58,3,detail)) +
    path('M348 68A42 42 0 0 1 432 68Z',detail)+
    repeat(13,i => group(`translate(390 68) rotate(${-84+i*14})`,stroke('M0 -48V-57',main,2))) +
    stroke('M321 68H459',ink,3));
  if (art === 'papers') return (
    mirror(stroke('M40 44H251M105 53H240',main,1.5,.56) + star(272,48,11,detail)) +
    repeat(5,i => group(`translate(${306+i*42} 46) rotate(${i*6-12})`,
      path('M-25 -27H25V27H-25Z',[main,soft,detail,ink,main][i]) +
      stroke('M-20 23V-22H20V23Z',white,1,.8) + disk(-12,-14,3,white,.95))));
  if (art === 'press') return (
    stroke('M38 36H742M38 82H742',ink,2)+
    repeat(92,i => stroke(`M${40+i*7.7} 69v-${i%6===0 ? 21 : 8}`,main,1.5))+
    path('M325 34H455V84H325Z',paper)+
    repeat(7,i => path(`M${332+i*16} 73l15 -29h8l-15 29Z`,i===6 ? detail : main)));
  if (art === 'gallery') return (
    path('M0 0H780V55H0Z',soft) + disk(135,22,92,main)+disk(608,0,111,detail)+
    path('M0 4L321 138L462 0Z',ink,.9) + path('M493 0L629 119L780 0Z',main,.88) +
    disk(390,78,62,pale)+disk(390,78,47,detail) +
    repeat(9,i=>ring(228,24,49+i*6,white,1.4)) +
    repeat(13,i=>stroke(`M${501+i*10} 9l-54 90`,ink,2))+
    stroke('M68 93H705',white,2)+star(693,63,22,white));
  const line = main;
  const tape = repeat(6,i => stroke(`M${i*13} 0l-20 33`,ink,4));
  return mirror(path('M0 0H182Q110 64 0 112Z',main,.23) +
    group('translate(86 15) rotate(31)',path('M-49 -46H42V43H-49Z',detail)+stroke('M-49 -46H42V43H-49Z',line,4))+
    group('translate(216 5) rotate(-12)',tape) +
    disk(19,96,32,soft)+star(181,93,25,main) + star(96,121,10,detail) +
    stroke('M203 54q16 31 32 0t32 0t32 0t32 0',line,7) +
    disk(297,92,8,detail)+disk(195,16,7,main)) +
    repeat(4,i=>stroke(`M${320+13*i} 92a${70-13*i} ${70-13*i} 0 0 1 ${140-26*i} 0`,[main,detail,pale,soft][i],11));
}

function filigree({art,main,detail,ink,dark}) {
  const line = dark ? detail : main, trim = dark ? mix(detail,white,.51) : detail;
  const fan = repeat(17,i => group(`rotate(${-80+i*10})`,
    path('M0 0L-5 -59L0 -72L5 -59Z',i%2 ? line : trim,i%2 ? .55 : .95)));
  if (art === 'deco') return (
    mirror(stroke('M18 125V18H338L390 78M26 112V26H325L390 99M40 126V46H314L390 115',line,2)+
      stroke('M0 103L83 20M0 89L69 20M77 62H295',trim,1.3)+star(79,62,10,trim)+
      repeat(16,i => disk(102+i*12,73,1.6,line))) +
    group('translate(390 106)',fan)+star(390,94,18,ink));
  if (art === 'lotus') return (
    mirror(stroke('M36 96Q112 10 229 78T390 85M18 84Q114 1 224 70T390 77',main,1.6)+
      group('translate(158 64) scale(.5)',fan)+disk(238,80,5,trim)+star(302,98,10,main)) +
    group('translate(390 119)',repeat(9,i=>group(`rotate(${-72+i*18})`,
      path('M0 0Q-39 -35 0 -93Q37 -41 0 0',i%2 ? trim : line,.77)+stroke('M0 -10V-79',white,1.5,.8)))) +
    disk(390,113,10,trim));
  const cloud = stroke('M0 94H198q50 0 50 -22q0 -18 -20 -18q-23 -2 -24 18H52q-26 0 -26 -16q0 -18 26 -18H146q28 0 28 15q0 11 -14 11H86',line,3);
  return mirror(cloud+stroke('M20 111H220L266 65H334M0 23H251L282 52H321',trim,2.4)+
    star(295,86,12,trim)+disk(303,37,3,line)) +
    ring(390,71,56,trim,2)+ring(390,71,50,line,1.6)+
    flower(390,71,.92,main,trim,12,15)+flower(390,71,.54,trim,main,8);
}

const painters = {
  spray:botanicals, blossom:botanicals,
  ridge:landscape, moon:landscape, tide:ribbons, silk:ribbons, stars:celestial, orbit:celestial,
  arc:geometry, gallery:geometry, confetti:geometry, papers:geometry, press:geometry, prism:geometry,
  deco:filigree, lotus:filigree, scroll:filigree, horizon,
};

export function mastheadPNG(id, themeId) {
  const design = mastheadDesign(id, themeId);
  const {art,main,detail,height} = design;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="780" height="${height}" viewBox="0 0 780 ${height}">
    <defs>
      <linearGradient id="across" x2="1" y2=".35"><stop stop-color="${main}"/><stop offset="1" stop-color="${detail}"/></linearGradient>
      <linearGradient id="fade" x2="0" y2="1"><stop stop-color="${detail}" stop-opacity=".58"/><stop offset="1" stop-color="${main}" stop-opacity="0"/></linearGradient>
      <linearGradient id="mist" x2="0" y2="1"><stop stop-color="white" stop-opacity=".02"/><stop offset="1" stop-color="white" stop-opacity=".66"/></linearGradient>
      <radialGradient id="orb" cx=".35" cy=".2" r=".8"><stop stop-color="${detail}"/><stop offset=".6" stop-color="${main}"/><stop offset="1" stop-color="${design.paper}"/></radialGradient>
      <radialGradient id="halo"><stop stop-color="${detail}" stop-opacity=".87"/><stop offset="1" stop-color="${main}" stop-opacity="0"/></radialGradient>
    </defs>
    ${painters[art](design)}
  </svg>`;
  return new Resvg(svg, {font:{loadSystemFonts:false}}).render().asPng();
}
