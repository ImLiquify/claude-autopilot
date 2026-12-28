// The What's new screen: the way a phone shows an update. A tall picture says it is installed, and each change is a row with an icon of its own.
// Plain SVG with CSS motion that plays once and rests (no tokens, no script).

import { FONT, STYLE, robot } from './banner'
import { newsLine } from './logic'

// One change as a row: "0.29.0: Swarms. When a job is big…" is titled "Swarms"; a line without a short opening is all title.
export const newsRow = (line: string) => {
  const { version, lead, text } = newsLine(line)
  const title = lead ? lead.replace(/[.:]$/, '') : text
  return { version, title, text: lead ? text.charAt(0).toUpperCase() + text.slice(1) : '' }
}
export const isFix = (title: string) => /^fix(e[sd])?\b/i.test(title)
export const NEWS_ROWS = 4 // what fits the band, with its button, without scrolling

// ---------- The fit: the desktop app shows about 350 pixels of the band before it scrolls and says only how many columns (7.5 pixels) it is wide, so the card's height is
// worked out here, and the roomiest step that keeps Continue in sight is taken. Sizes are the app's own text sizes; `gap` and `block` are rows of 20 pixels.
export const NEWS_HIGH = 330
const LINE = { title: 28, heading: 20, body: 20, footnote: 17, caption: 17 }, WIDE = { title: 11.6, heading: 8.2, body: 7.6, footnote: 6.6, caption: 6.1 } // a line's height, a letter's width
const STEPS = [
  { head: 'title', icon: 34, title: 'body', titleMax: 3, text: 'footnote', textMax: 3, plainMax: 4, gap: 0.4, block: 0.6, tall: 188, flat: 480 },
  { head: 'heading', icon: 26, title: 'body', titleMax: 2, text: 'footnote', textMax: 1, plainMax: 2, gap: 0.4, block: 0.4, tall: 150, flat: 360 },
  { head: 'heading', icon: 20, title: 'footnote', titleMax: 2, text: 'caption', textMax: 1, plainMax: 2, gap: 0.2, block: 0.4, tall: 120, flat: 260 },
  { head: 'heading', icon: 20, title: 'footnote', titleMax: 1, text: 'caption', textMax: 1, plainMax: 1, gap: 0.2, block: 0.2, tall: 104, flat: 0 },
] as const
type Row = { title: string; text: string }
// How high the card comes out, in pixels, and how wide its picture is drawn (0: left out).
export const newsHeight = (cols: number, rows: readonly Row[], s: typeof STEPS[number]) => {
  // Beside the words the picture narrows before the buttons would take two lines.
  const narrow = cols < 66, inner = cols * 7.5 - 30, hero = Math.floor(narrow ? Math.min(s.flat, inner) : Math.max(104, Math.min(s.tall, inner - 16 - 320)))
  const list = narrow ? inner : inner - hero - 16, words = list - s.icon - 12
  const lines = (chars: number, size: keyof typeof WIDE, room: number, most = 9) => Math.min(most, Math.max(1, Math.ceil(chars * WIDE[size] * 1.08 / room)))
  const row = (r: Row) => Math.max(s.icon, r.text ? lines(r.title.length, s.title, words, s.titleMax) * LINE[s.title] + lines(r.text.length, s.text, words, s.textMax) * LINE[s.text]
    : lines(r.title.length, s.text, words, s.plainMax) * LINE[s.text])
  const column = lines(23, s.head, list) * LINE[s.head] + rows.reduce((h, r) => h + s.gap * 20 + row(r), 0) + s.block * 20 + (list < 320 ? 64 : 28) // the buttons take two lines where one is short
  const picture = hero * (narrow ? HERO.flat[1] / HERO.flat[0] : HERO.tall[1] / HERO.tall[0])
  return { hero, height: Math.ceil(26 + (narrow ? column + (hero ? picture + 16 : 0) : Math.max(column, picture))) }
}
// The last step still too high for this many changes: show one change fewer, never fewer than one.
export const fitNews = (cols: number, rows: readonly Row[]) => {
  for (let count = rows.length; ; count--) {
    for (const s of STEPS) {
      const { hero, height } = newsHeight(cols, rows.slice(0, count), s)
      if (height <= NEWS_HIGH) return { ...s, hero, height, count }
    }
    if (count <= 1) return { ...STEPS[STEPS.length - 1]!, hero: 0, height: NEWS_HIGH, count }
  }
}

// ---------- Icons: white line drawings (24 x 24) on a coloured tile, picked by what the change is about; its title counts before its text.
const line = (d: string) => `<path d="${d}"/>`, dot = (x: number, y: number, r = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="none"/>`
const ICONS: readonly [name: string, about: RegExp, from: string, to: string, art: string][] = [
  ['fix', /^fix(e[sd])?\b/i, '#a3a19a', '#75736c', line('M14.6 6.2a4.2 4.2 0 0 0-5.3 5.4l-4.5 4.5a1.95 1.95 0 0 0 2.8 2.8l4.5-4.5a4.2 4.2 0 0 0 5.4-5.3l-2.6 2.6-2.4-.5-.5-2.4z')],
  ['swarm', /swarm|helper/i, '#9b7be8', '#6f4fc4', line('M12 9v3M12 12H6.5v2.5M12 12h5.5v2.5') + `<circle cx="12" cy="6.6" r="2.4"/><circle cx="6.5" cy="17" r="2.2"/><circle cx="17.5" cy="17" r="2.2"/>`],
  ['lock', /\block/i, '#f2b04b', '#d9861f', `<rect x="6" y="11" width="12" height="8" rx="2.2"/>` + line('M8.6 11V8.6a3.4 3.4 0 0 1 6.8 0V11')],
  ['past', /older|earlier|history|look back/i, '#5aa9ee', '#2f78cc', `<circle cx="12" cy="12" r="7"/>` + line('M12 8v4.2l2.8 1.7')],
  ['news', /what's new|update|changelog/i, '#e58a69', '#c65f3b', line('M12 5v9m-3.8-3.6L12 14.2l3.8-3.8M5.8 17.8h12.4')],
  ['tour', /\btour|\bguide|\?/i, '#5aa9ee', '#2f78cc', line('M9.3 9.4a2.75 2.75 0 1 1 4.1 2.4c-.95 .55-1.4 1-1.4 2.1') + dot(12, 17.6, 1.2)],
  ['look', /icon|picture|glow|look|colou?r|design/i, '#ec7fa9', '#c94f80', `<rect x="5" y="6" width="14" height="12" rx="2.6"/>` + line('M5.6 16l3.9-3.9 3 3 2.3-2.2 3.8 3.6') + dot(14.9, 9.5, 1.3)],
  ['settings', /setting|\btabs?\b|switch|\boff\b|button/i, '#8d99ab', '#5f6b7e', line('M5 8.5h6M16 8.5h3M5 15.5h3M13 15.5h6') + `<circle cx="13.5" cy="8.5" r="2.2"/><circle cx="10.5" cy="15.5" r="2.2"/>`],
  ['limits', /limit|usage|hour|week|figure|allowance/i, '#4fc3b4', '#23917f', line('M5.6 16.4a7.2 7.2 0 1 1 12.8 0M12 13.2l3-3.6') + dot(12, 13.4, 1.4)],
  ['chat', /chat|shorten|compact|clear|summar/i, '#62c97d', '#2f9a51', line('M7.5 6h9A2.5 2.5 0 0 1 19 8.5v5a2.5 2.5 0 0 1-2.5 2.5H12l-3.6 3v-3h-.9A2.5 2.5 0 0 1 5 13.5v-5A2.5 2.5 0 0 1 7.5 6z')],
  ['save', /token|cost|price|cheap|lean|smaller|lighter|faster|scroll/i, '#62c97d', '#2f9a51', line('M13 4.8L6.8 13H12l-1 6.2L17.2 11H12z')],
  ['model', /model|effort|version|opus|sonnet|haiku|fable/i, '#e58a69', '#c65f3b', `<rect x="7.5" y="7.5" width="9" height="9" rx="2"/>` + line('M10 4.8v2.7M14 4.8v2.7M10 16.5v2.7M14 16.5v2.7M4.8 10h2.7M4.8 14h2.7M16.5 10h2.7M16.5 14h2.7')],
  ['new', /^/, '#f2b04b', '#d9861f', line('M12 5c.7 4.2 2.8 6.3 7 7-4.2 .7-6.3 2.8-7 7-.7-4.2-2.8-6.3-7-7 4.2-.7 6.3-2.8 7-7z')],
]
export const iconName = (title: string, text = '') => (ICONS.find(([n, re]) => n !== 'new' && re.test(title)) ?? ICONS.find(([, re]) => re.test(text)))![0]
export const ICON = 34
export const newsIcon = (name: string) => {
  const [, , from, to, art] = ICONS.find(([n]) => n === name) ?? ICONS[ICONS.length - 1]!
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ICON}" height="${ICON}" viewBox="0 0 34 34"><linearGradient id="a" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>
<rect width="34" height="34" rx="9" fill="url(#a)"/><g transform="translate(5 5)" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg>`
}

// ---------- The picture: the crab as an app icon (without its laptop), a bar that fills the way an install does, then the version. Tall beside the list; flat above it where the column is narrow.
export const HERO = { tall: [188, 292], flat: [480, 104] } as const
export const newsHero = (version: string, flat = false) => {
  const [w, h] = flat ? HERO.flat : HERO.tall, v = version.replace(/[^\d.]/g, '')
  const [ix, iy, x, bar, num, sub] = flat ? [98, 12, 296, 50, 54, 76] : [54, 56, 94, 190, 210, 234]
  const text = (y: number, size: number, weight: number, s: string, more = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${weight}" fill="#fff"${more} ${FONT}>${s}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${STYLE}<style>
.ic{animation:ic .7s cubic-bezier(.2,.9,.3,1.25) both;transform-origin:${ix + 40}px ${iy + 40}px}@keyframes ic{0%{opacity:0;transform:scale(.7)}100%{opacity:1;transform:scale(1)}}
.pg{animation:pg 2.1s linear both}@keyframes pg{0%{opacity:0}12%,86%{opacity:1}100%{opacity:0}}
.fl{animation:fl 1.5s cubic-bezier(.5,.1,.3,1) .25s both;transform-origin:${x - 44}px 0}@keyframes fl{0%{transform:scaleX(.03)}45%{transform:scaleX(.55)}65%{transform:scaleX(.62)}100%{transform:scaleX(1)}}
.nm{animation:nm .6s ease-out 1.95s both}.sb{animation:nm .6s ease-out 2.15s both}@keyframes nm{0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:none}}
.tk{stroke-dasharray:14;animation:tk .35s ease-out 2.5s both}@keyframes tk{0%{stroke-dashoffset:14}100%{stroke-dashoffset:0}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>
<linearGradient id="bg" x2=".6" y2="1"><stop stop-color="#eb9a74"/><stop offset=".55" stop-color="#d06a45"/><stop offset="1" stop-color="#a94a2b"/></linearGradient><clipPath id="c"><path transform="translate(${ix - 21} ${iy}) scale(5)" d="M5.5 0H20V13H8V9H5.5Z"/></clipPath><clipPath id="r"><rect width="${w}" height="${h}" rx="14"/></clipPath>
<g clip-path="url(#r)"><rect width="${w}" height="${h}" fill="url(#bg)"/><g fill="#fff"><circle cx="${ix + 40}" cy="${iy + 40}" r="72" opacity=".08"/><circle cx="${ix + 40}" cy="${iy + 40}" r="108" opacity=".07"/><circle cx="${ix + 40}" cy="${iy + 40}" r="150" opacity=".05"/></g></g>
<g class="ic"><rect x="${ix}" y="${iy + 3}" width="80" height="80" rx="19" fill="#5e2411" opacity=".18"/><rect x="${ix}" y="${iy}" width="80" height="80" rx="19" fill="#fdf8f0"/><g clip-path="url(#c)">${robot(ix - 21, iy, 'idle', 5)}</g></g>
<g class="pg" opacity="0"><rect x="${x - 44}" y="${bar}" width="88" height="5" rx="2.5" fill="#fff" opacity=".35"/><rect class="fl" x="${x - 44}" y="${bar}" width="88" height="5" rx="2.5" fill="#fff"/></g>
<g class="nm">${text(num, 34, 650, v, ' letter-spacing="-.8"')}</g>
<g class="sb">${text(sub, 13, 500, 'Up to date', ' dx="9"')}<path class="tk" d="M${x - 40} ${sub - 4}l3 3.2l5.6 -6.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
}
