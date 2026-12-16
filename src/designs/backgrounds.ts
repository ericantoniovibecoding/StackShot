import type { Style } from '../../shared/model'

const svg = (body: string, view = '0 0 1200 800') =>
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="${view}" preserveAspectRatio="none">${body}</svg>`,
  )
function silk(colors: string[]) {
  const [a, b, c, d, e, f] = colors
  return `url("${svg(`<defs>
 <linearGradient id="sky" x2="95%" y2="65%"><stop stop-color="${a}"/><stop offset=".48" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
 <linearGradient id="fold" x1="20%" y1="0%" x2="75%" y2="100%"><stop stop-color="${b}"/><stop offset=".42" stop-color="${d}"/><stop offset="1" stop-color="${e}"/></linearGradient>
 <linearGradient id="base" x2="100%" y2="40%"><stop stop-color="${f}"/><stop offset=".58" stop-color="${d}"/><stop offset="1" stop-color="${c}"/></linearGradient>
 <filter id="soft" x="-35%" y="-70%" width="180%" height="260%"><feGaussianBlur stdDeviation="42"/></filter>
 </defs>
 <rect width="1200" height="800" fill="url(#sky)"/>
 <g filter="url(#soft)">
 <path d="M-180 585 Q85 28 480 85 T1350 -80 L1400 900 -200 900Z" fill="url(#fold)" />
 <path d="M-120 590 C50 740 420 815 750 560 S1090 130 1400 190 V930 H-120Z" fill="url(#base)" />
 <path d="M525 950 C810 735 875 660 1060 420 Q1160 300 1390 345 V1000Z" fill="${e}" opacity=".72"/>
 <path d="M-160 330 Q130 336 390 655 T1050 960 H-160Z" fill="${f}" opacity=".95"/>
 <path d="M-60 395 Q-5 75 350 -75 H-60Z" fill="${a}"/>
 </g>`)}")`
}
export const backgrounds = [
  ['Atardecer', silk(['#ff8b38', '#ffddb1', '#979bff', '#ff937e', '#8245da', '#ff521a'])],
  ['Aurora', silk(['#75ebff', '#baffed', '#426bff', '#61baff', '#28207d', '#245de4'])],
  ['Orquídea', silk(['#d0a6ff', '#eddcff', '#8588ff', '#b45cf0', '#593bdf', '#ec78be'])],
  ['Menta', silk(['#24c588', '#b3ffd4', '#13a8c8', '#5acfb4', '#115b68', '#158377'])],
  [
    'Medianoche',
    'radial-gradient(ellipse at 18% 0%, #71788e,transparent 58%),linear-gradient(130deg,#232835,#080a12)',
  ],
  ['Melocotón', 'linear-gradient(138deg,#fff1ce,#ff9c6a 59%,#ff6076)'],
  ['Horizonte', 'linear-gradient(150deg,#71a8ff,#abcbff 48%,#ede0ff)'],
  ['Algodón', 'linear-gradient(135deg,#ffc3cc,#facded 44%,#ad9afa)'],
  ['Lima', 'linear-gradient(135deg,#e9ff9f,#75ebaf 55%,#34c9c5)'],
  ['Niebla', 'linear-gradient(145deg,#fafaff,#b9bfce)'],
  ['Lava', silk(['#ffe085', '#ff944e', '#f83368', '#ec3756', '#400326', '#d51836'])],
  [
    'Océano',
    'radial-gradient(at 15% 20%,#42dfff,transparent 64%),linear-gradient(125deg,#140a62,#1511a6)',
  ],
  ['Neón', 'linear-gradient(118deg,#9327ff,#fd33b0 55%,#ffbc45)'],
  ['Arena', 'linear-gradient(145deg,#d9ba94,#ffe8ce 60%,#c68f6d)'],
  [
    'Bosque',
    'radial-gradient(at 90% 10%,#a2c877,transparent 65%),linear-gradient(138deg,#073535,#158262)',
  ],
  ['Terracota', 'linear-gradient(155deg,#ffba94,#bb544e 54%,#702543)'],
  ['Duna', silk(['#f39426', '#fff0ad', '#fff9da', '#ffbe55', '#b45612', '#f07d24'])],
  ['Cielo', 'radial-gradient(at 50% 20%,#fff,#bcdeff 55%,#84bdff)'],
  ['Pizarra', 'linear-gradient(120deg,#889ba7,#4d5b6d 54%,#273043)'],
  ['Carbón', 'linear-gradient(145deg,#434343,#090909)'],
] as const
export const texture = `url("${svg('<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="3" stitchTiles="stitch"/></filter><rect width="1200" height="800" filter="url(#n)"/>')}")`
export function paint(s: Style) {
  switch (s.background) {
    case 'preset':
      return backgrounds[s.preset][1]
    case 'solid':
      return s.color
    case 'linear':
      return `linear-gradient(${s.angle}deg,${s.color},${s.color2})`
    case 'radial':
      return `radial-gradient(circle at center,${s.color},${s.color2})`
    case 'multi':
      return `radial-gradient(ellipse at 10% 12%,${s.color},transparent 70%),radial-gradient(ellipse at 85% 70%,${s.color2},transparent 65%),${s.color3}`
    case 'image':
      return s.photo ? `url("${s.photo}")` : s.color
    case 'clear':
      return s.format === 'jpeg' ? '#ffffff' : 'transparent'
  }
}
