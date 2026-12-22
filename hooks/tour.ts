// The tour behind the ?: one short looping picture per step, drawn as plain SVG with CSS motion like the bar itself (no tokens, no script).
// It opens by itself once, on a first install and on the first start after the update that added it.
// The pictures are only watched: the text says what to press in the real bar, and Next moves on. Finishing it makes the ? glow softly three times.

import { FONT, STYLE, robot, type Pose } from './banner'

export const TOUR_W = 700, TOUR_H = 140
export type TourStep = { key: string; title: string; text: string; art: () => string }

const CLAY = '#d97757', GREEN = '#22c55e', AMBER = '#f0a43a', RED = '#e5484d'

// ---------- Motion. Every moving part has a resting look in its plain markup, which is what shows when motion is reduced.
const motion = (id: string, sec: number, frames: [number, string][], ease = 'ease-in-out') =>
  `.${id}{animation:${id} ${sec}s ${ease} infinite}@keyframes ${id}{${frames.map(([p, css]) => `${p}%{${css}}`).join('')}}`
// Seen from `from` to `to` percent of the loop, with a short fade and a small rise on the way in.
const seen = (id: string, sec: number, from: number, to: number, rise = 4) => {
  const f: [number, string][] = []
  const off = `opacity:0;transform:translateY(${rise}px)`, on = 'opacity:1;transform:translateY(0)'
  if (from > 0) f.push([0, off], [from, off], [from + 3, on]); else f.push([0, on])
  if (to < 100) f.push([to - 2, on], [to, 'opacity:0;transform:translateY(0)'], [100, 'opacity:0;transform:translateY(0)']); else f.push([100, on])
  return motion(id, sec, f, 'ease-out')
}
const arrow = 'M0 0V17.5L4.4 13.4L7.3 20L10.3 18.7L7.5 12.3H13.4Z'
// The pointer: glides along `stops` ([percent, x, y]), and dips where it presses; a ring spreads from each press.
const pointer = (sec: number, stops: [number, number, number][], presses: number[]) => {
  const last = stops[stops.length - 1]!
  const at = (p: number) => [...stops].reverse().find(s => s[0] <= p) ?? stops[0]!
  const css = motion('cur', sec, stops.map(([p, x, y]) => [p, `transform:translate(${x}px,${y}px)`]))
    + motion('dip', sec, [[0, 'transform:scale(1)'], ...presses.flatMap(p => [[p - 2, 'transform:scale(1)'], [p, 'transform:scale(.82)'], [p + 2, 'transform:scale(1)']] as [number, string][]), [100, 'transform:scale(1)']])
    + presses.map((p, i) => motion(`ring${i}`, sec, [[0, 'opacity:0;transform:scale(.3)'], [p, 'opacity:0;transform:scale(.3)'], [p + 1, 'opacity:.9;transform:scale(.4)'], [p + 9, 'opacity:0;transform:scale(1.5)'], [100, 'opacity:0;transform:scale(1.5)']], 'ease-out')).join('')
  const art = presses.map((p, i) => { const [, x, y] = at(p); return `<g transform="translate(${x} ${y})"><circle class="ring${i}" r="15" fill="none" stroke="${CLAY}" stroke-width="2.5" opacity="0"/></g>` }).join('')
    + `<g class="cur" transform="translate(${last[1]} ${last[2]})"><g class="dip"><path d="${arrow}" fill="#1f1e1b" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/></g></g>`
  return { css, art }
}

// ---------- Parts, in the bar's own colours and type.
const T = (x: number, y: number, s: string, o: { size?: number; weight?: number; cls?: string; anchor?: string; fill?: string } = {}) =>
  `<text ${o.fill ? `fill="${o.fill}"` : `class="${o.cls ?? 't1'}"`} x="${x}" y="${y}" font-size="${o.size ?? 13}" font-weight="${o.weight ?? 500}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''} ${FONT}>${s}</text>`
const panel = (x: number, y: number, w: number, h: number, body: string, cls = '') => `<g${cls ? ` class="${cls}"` : ''}><rect class="in" x="${x}" y="${y}" width="${w}" height="${h}" rx="11"/>${body}</g>`
const lock = (x: number, y: number) => `<g transform="translate(${x} ${y})"><rect x="0.8" y="5" width="9.4" height="7.4" rx="2" fill="${CLAY}"/><path d="M2.8 5V3.4a2.7 2.7 0 0 1 5.4 0V5" fill="none" stroke="${CLAY}" stroke-width="1.6"/></g>`
const tick = (x: number, y: number, c = GREEN) => `<path d="M${x} ${y}l3.4 3.6l6.4 -7.4" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
// The model card of the bar, small: the crab, the model and effort, and why.
const pick = (x: number, y: number, title: string, sub: string, pose: Pose, locked = false) =>
  panel(x, y, 250, 72, `${robot(x + 10, y + 8, pose, 4)}${T(x + 112, y + 32, title, { size: 15, weight: 600 })}${locked ? lock(x + 112, y + 41) : ''}${T(x + 112 + (locked ? 16 : 0), y + 52, sub, { size: 12, cls: 't2', weight: 400 })}`)
// The message box, with the text typed in from `from` to `to` percent and gone at `end`.
const typed = (id: string, sec: number, x: number, y: number, s: string, from: number, to: number, end: number) => {
  const w = s.length * 7.4 + 4
  return {
    css: motion(`${id}w`, sec, [[0, `transform:translateX(-${w}px)`], [from, `transform:translateX(-${w}px)`], [to, 'transform:translateX(0)'], [100, 'transform:translateX(0)']], `steps(${s.length})`) + seen(id, sec, Math.max(0, from - 1), end, 0),
    art: (rest: boolean) => `<clipPath id="${id}c"><rect class="${id}w" x="${x - 2}" y="${y - 16}" width="${w + 4}" height="24"/></clipPath><g class="${id}"${rest ? '' : ' opacity="0"'}><g clip-path="url(#${id}c)">${T(x, y, s, { size: 13.5 })}</g></g>`,
  }
}
const chatBox = (x: number, y: number, w: number) => `<rect class="in" x="${x}" y="${y}" width="${w}" height="38" rx="12"/><rect x="${x + w - 31}" y="${y + 7}" width="24" height="24" rx="8" fill="${CLAY}"/><path d="M${x + w - 19} ${y + 25}v-12m-4.6 4.4l4.6 -4.6l4.6 4.6" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
const pill = (x: number, y: number, on: boolean, u = 1) => `<g transform="translate(${x} ${y}) scale(${u})"><rect x="1" y="1" width="30" height="15" rx="7.5" fill="none" stroke="#8a8a8a" stroke-width="1.5"/><circle cx="${on ? 23.5 : 8.5}" cy="8.5" r="3.9" fill="none" stroke="${on ? GREEN : '#a3a3a3'}" stroke-width="2.4"/></g>`

// The ? of the tour's button, centred on 0,0, and the whole button with its circle.
const ASK_STYLE = '.q{stroke:#6f6b62}.qd{fill:#6f6b62}@media (prefers-color-scheme: dark){.q{stroke:#a8a49a}.qd{fill:#a8a49a}}'
const askMark = (c?: string) => `<path d="M-2.3 -1.7a2.35 2.35 0 1 1 3.5 2.05c-.8 .45 -1.2 .85 -1.2 1.75" fill="none" ${c ? `stroke="${c}"` : 'class="q"'} stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><circle cy="4.3" r=".9" ${c ? `fill="${c}"` : 'class="qd"'}/>`
const ask = (x: number, y: number) => `<g transform="translate(${x} ${y})"><circle class="q" r="8" fill="none" stroke-width="1.3"/>${askMark()}</g>`

const stage = (css: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${TOUR_W}" height="${TOUR_H}" viewBox="0 0 ${TOUR_W} ${TOUR_H}">${STYLE}<style>
.bg{fill:#f3f0e8}.in{fill:#fffefb;stroke:#e1dbce}.soft{fill:#ebe6dc}${ASK_STYLE}
@media (prefers-color-scheme: dark){.bg{fill:#1f1e1c}.in{fill:#2b2a27;stroke:#403e39}.soft{fill:#3a3833}}
${css}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>
<rect class="bg" width="${TOUR_W}" height="${TOUR_H}" rx="12"/>${body}</svg>`

// ---------- The pictures.
const welcome = () => {
  const chips: [string, string, string][] = [['The right model', 'Opus for hard jobs, Sonnet for the rest', CLAY], ['The right effort', 'more thinking only where it pays', AMBER], ['Fewer tokens', 'long chats are kept short for you', GREEN]]
  const css = chips.map((_, i) => seen(`w${i}`, 9, 6 + i * 9, 100, 10)).join('')
  return stage(css, `${robot(56, 32, 'juggle', 6)}${chips.map(([a, b, c], i) => `<g class="w${i}">${panel(262, 12 + i * 40, 390, 34, `<circle cx="282" cy="${29 + i * 40}" r="5" fill="${c}"/>${T(298, 33.5 + i * 40, a, { weight: 600 })}${T(410, 33.5 + i * 40, b, { size: 12, cls: 't2', weight: 400 })}`)}</g>`).join('')}`)
}

const onOff = () => {
  const p = pointer(7, [[0, 262, 108], [12, 262, 108], [24, 82, 76], [70, 82, 76], [84, 262, 108], [100, 262, 108]], [28, 64])
  const css = p.css + seen('aOff', 7, 28, 64, 0) + motion('aOn', 7, [[0, 'opacity:1'], [28, 'opacity:1'], [29, 'opacity:0'], [64, 'opacity:0'], [65, 'opacity:1'], [100, 'opacity:1']])
  const name = T(128, 77, 'Autopilot', { size: 16, weight: 600 })
  return stage(css, `<g transform="translate(37 0)"><rect class="in" x="34" y="36" width="196" height="68" rx="14"/>${name}
<g class="aOn">${pill(54, 57, true, 1.75)}${pick(342, 34, 'Opus High', 'picked for this task', 'work')}</g>
<g class="aOff" opacity="0">${pill(54, 57, false, 1.75)}${panel(342, 34, 250, 72, `${T(467, 66, 'Normal Claude', { size: 15, weight: 600, anchor: 'middle' })}${T(467, 86, 'your own model and effort', { size: 12, cls: 't2', weight: 400, anchor: 'middle' })}`)}</g>${p.art}</g>`)
}

const choose = () => {
  const a = typed('ma', 10, 62, 74, 'Fix the typo in my README', 2, 16, 48), b = typed('mb', 10, 62, 74, 'Plan payments for my new shop', 52, 68, 99)
  const css = a.css + b.css + seen('ra', 10, 21, 48) + seen('rb', 10, 73, 99) + motion('go', 10, [[0, 'opacity:.25'], [16, 'opacity:.25'], [19, 'opacity:1'], [48, 'opacity:.25'], [68, 'opacity:.25'], [71, 'opacity:1'], [100, 'opacity:.25']])
  return stage(css, `${chatBox(46, 51, 292)}${a.art(false)}${b.art(true)}
<path class="go" d="M352 70h32m-7 -6l7 6l-7 6" fill="none" stroke="${CLAY}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<g class="ra" opacity="0">${pick(402, 34, 'Sonnet Low', 'quick, exact change', 'idle')}</g><g class="rb">${pick(402, 34, 'Opus Extra', 'one mistake is costly', 'work')}</g>`)
}

const limits = () => {
  const steps: [number, string][] = [[22, CLAY], [48, CLAY], [71, AMBER], [89, RED]]
  const D = 8, at = [0, 20, 40, 60]
  // The bar grows in the same four stages as the number beside it, then the window resets.
  const grow = motion('fill', D, [...steps.flatMap(([p, c], i) => [[at[i]! + (i ? 5 : 0), `transform:scaleX(${p / 100});fill:${c}`], [at[i]! + 19, `transform:scaleX(${p / 100});fill:${c}`]] as [number, string][]), [84, `transform:scaleX(.02);fill:${CLAY}`], [97, `transform:scaleX(.02);fill:${CLAY}`], [100, `transform:scaleX(.22);fill:${CLAY}`]])
  const css = grow + steps.map((_, i) => motion(`n${i}`, D, [[0, `opacity:${i ? 0 : 1}`], ...(i ? [[at[i]! + 2, 'opacity:0'], [at[i]! + 3, 'opacity:1']] as [number, string][] : []), [(at[i + 1] ?? 80) + 2, 'opacity:1'], [(at[i + 1] ?? 80) + 3, 'opacity:0'], [100, 'opacity:0']], 'step-end')).join('') + seen('n4', D, 83, 100, 0)
  const row = (y: number, label: string) => `${T(58, y, label, { size: 13, cls: 't2' })}<rect class="soft" x="160" y="${y - 9}" width="170" height="9" rx="4.5"/>`
  const num = (i: number, s: string, sub: string, rest = false) => `<g class="n${i}"${rest ? '' : ' opacity="0"'}>${T(378, 52, s, { size: 14, weight: 600, cls: 't1 num', anchor: 'end' })}${T(390, 52, sub, { size: 12, cls: 't2 num', weight: 400 })}</g>`
  return stage(`.fill{transform-origin:160px 0}${css}`, `<g transform="translate(18 0)">${panel(40, 22, 460, 96, `${row(52, '5-hour session')}<clipPath id="bc"><rect x="160" y="43" width="170" height="9" rx="4.5"/></clipPath><g clip-path="url(#bc)"><rect class="fill" x="160" y="43" width="170" height="9" fill="${CLAY}" transform="scale(.48 1)"/></g>
${num(0, '22%', 'resets in 4h 10m')}${num(1, '48%', 'resets in 2h 55m', true)}${num(2, '71%', 'resets in 1h 30m')}${num(3, '89%', 'resets in 24m')}${num(4, '0%', 'reset')}
${row(76, 'Week')}<rect x="160" y="67" width="66" height="9" rx="4.5" fill="${CLAY}"/>${T(378, 76, '39%', { size: 14, weight: 600, cls: 't1 num', anchor: 'end' })}${T(390, 76, 'resets in 3d 4h', { size: 12, cls: 't2 num', weight: 400 })}
${T(58, 101, 'This chat 42k re-read per message', { size: 12, cls: 't2', weight: 400 })}`)}
${([['plenty left', CLAY], ['over 65%', AMBER], ['over 85%', RED]] as const).map(([s, c], i) => `<circle cx="530" cy="${46 + i * 24}" r="5" fill="${c}"/>${T(544, 50.5 + i * 24, s, { size: 12.5, cls: 't2' })}`).join('')}</g>`)
}

const effort = () => {
  const p = pointer(8, [[0, 330, 112], [10, 330, 112], [24, 492, 48], [44, 492, 48], [56, 394, 94], [78, 394, 94], [92, 330, 112], [100, 330, 112]], [28, 62])
  const names = ['Low', 'Medium', 'High', 'Extra high'], xs = [212, 288, 382, 470]
  const css = p.css + seen('ch', 8, 30, 92, -6) + motion('was', 8, [[0, 'opacity:1'], [62, 'opacity:1'], [63, 'opacity:0'], [93, 'opacity:0'], [94, 'opacity:1'], [100, 'opacity:1']], 'step-end') + motion('nw', 8, [[0, 'opacity:0'], [62, 'opacity:0'], [63, 'opacity:1'], [93, 'opacity:1'], [94, 'opacity:0'], [100, 'opacity:0']], 'step-end')
  return stage(css, `<rect class="in" x="36" y="22" width="628" height="40" rx="12"/>${pill(50, 33.5, true)}${T(90, 47, 'Autopilot', { weight: 600 })}
<g class="was">${T(556, 47, 'Max effort: Extra high', { anchor: 'end', weight: 600 })}</g><g class="nw" opacity="0">${T(556, 47, 'Max effort: High', { anchor: 'end', weight: 600 })}</g>${T(650, 47, '▾ Minimize', { anchor: 'end', cls: 't2' })}
<g class="ch"><rect class="in" x="196" y="72" width="374" height="38" rx="12"/>${names.map((n, i) => T(xs[i]!, 96, n, { cls: 't2' })).join('')}<g class="was">${tick(xs[3]! + 69, 91)}</g><g class="nw" opacity="0">${tick(xs[2]! + 33, 91)}</g></g>${p.art}`)
}

const lockIt = () => {
  const p = pointer(9, [[0, 372, 108], [14, 372, 108], [22, 321, 72], [36, 321, 72], [50, 372, 108], [64, 372, 108], [72, 321, 72], [84, 321, 72], [96, 372, 108], [100, 372, 108]], [25, 75])
  const a = typed('la', 9, 62, 74, '?fable', 3, 13, 26), b = typed('lb2', 9, 62, 74, '?on', 55, 63, 76)
  const css = p.css + a.css + b.css + seen('pl', 9, 27, 76) + motion('pa', 9, [[0, 'opacity:1'], [26, 'opacity:1'], [27, 'opacity:0'], [76, 'opacity:0'], [79, 'opacity:1'], [100, 'opacity:1']])
  return stage(css, `${chatBox(46, 51, 292)}${a.art(true)}${b.art(false)}
<path d="M352 70h32m-7 -6l7 6l-7 6" fill="none" stroke="${CLAY}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<g class="pa" opacity="0">${pick(402, 34, 'Opus High', 'Autopilot picks', 'idle')}</g><g class="pl">${pick(402, 34, 'Fable High', 'locked in this chat', 'think', true)}</g>${p.art}`)
}

const swarm = () => {
  const D = 9, xs = [262, 366, 470, 574], parts = ['Home', 'Pricing', 'About', 'Contact']
  const css = xs.map((x, i) => seen(`h${i}`, D, 14 + i * 5, 97, 8)
    + motion(`b${i}`, D, [[0, 'transform:scaleX(0)'], [22 + i * 4, 'transform:scaleX(0)'], [56 + [6, 0, 12, 4][i]!, 'transform:scaleX(1)'], [100, 'transform:scaleX(1)']], 'linear') + `.b${i}{transform-origin:${x}px 0}`
    + seen(`k${i}`, D, 56 + [6, 0, 12, 4][i]!, 97, 0)).join('') + motion('ln', D, [[0, 'stroke-dashoffset:60'], [8, 'stroke-dashoffset:60'], [18, 'stroke-dashoffset:0'], [100, 'stroke-dashoffset:0']]) + '.ln{stroke-dasharray:60}' + seen('dn', D, 74, 97, 0) + seen('pn', D, 0, 74, 0)
  return stage(css, `${robot(44, 12, 'think', 5)}${T(104, 94, 'Opus', { size: 14, weight: 600, anchor: 'middle' })}<g class="pn" opacity="0">${T(104, 113, 'plans and briefs', { size: 12, cls: 't2', weight: 400, anchor: 'middle' })}</g><g class="dn">${T(104, 113, 'checks the whole', { size: 12, cls: 't2', weight: 400, anchor: 'middle' })}</g>
<path class="ln" d="M176 62h60m-8 -7l8 7l-8 7" fill="none" stroke="${CLAY}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
${xs.map((x, i) => `<g class="h${i}">${robot(x - 8, 14, 'work', 4)}${T(x, 83, 'Sonnet', { size: 12.5, weight: 600 })}<rect class="soft" x="${x}" y="91" width="76" height="6" rx="3"/><rect class="b${i}" x="${x}" y="91" width="76" height="6" rx="3" fill="${CLAY}"/>${T(x, 113, parts[i]!, { size: 12, cls: 't2', weight: 400 })}</g><g class="k${i}">${tick(x + 64, 108)}</g>`).join('')}`)
}

const settings = () => {
  const p = pointer(8, [[0, 600, 104], [10, 600, 104], [24, 645, 31], [44, 645, 31], [58, 490, 63], [82, 490, 63], [94, 600, 104], [100, 600, 104]], [28, 64])
  const names = ['General', 'Saving tokens', 'Swarms', 'Long chats', 'Alerts']
  const css = p.css + seen('sheet', 8, 30, 97, 10) + motion('sOn', 8, [[0, 'opacity:1'], [64, 'opacity:1'], [65, 'opacity:0'], [97, 'opacity:0'], [98, 'opacity:1'], [100, 'opacity:1']], 'step-end') + motion('sOff', 8, [[0, 'opacity:0'], [64, 'opacity:0'], [65, 'opacity:1'], [97, 'opacity:1'], [98, 'opacity:0'], [100, 'opacity:0']], 'step-end')
  return stage(css, `${T(42, 33, 'Lock a model in this chat: ?fable ?opus ?sonnet ?haiku', { size: 12, cls: 't2', weight: 400 })}${ask(606, 29)}<g transform="translate(645 29)"><circle r="7" fill="none" stroke="${CLAY}" stroke-width="3"/><circle r="9.6" fill="none" stroke="${CLAY}" stroke-width="3" stroke-dasharray="3.4 4.14"/></g>
<g class="sheet"><g transform="translate(-66 0)"><rect class="in" x="230" y="8" width="352" height="120" rx="12"/><rect class="soft" x="238" y="57" width="104" height="22" rx="7"/>${names.map((t, i) => T(248, 28 + i * 22, t, { size: 12.5, weight: i === 2 ? 600 : 500, cls: i === 2 ? 't1' : 't2' })).join('')}<rect class="soft" x="350" y="18" width="1.5" height="100"/>${T(364, 33, 'Swarms', { size: 13.5, weight: 600 })}${T(364, 66, 'Swarm big jobs', { size: 13 })}${T(364, 83, 'Opus plans, Sonnet does the parts', { size: 11, cls: 't2', weight: 400 })}<g class="sOn">${pill(536, 53, true)}</g><g class="sOff" opacity="0">${pill(536, 53, false)}</g></g></g>${p.art}`)
}

export const TOUR: readonly TourStep[] = [
  { key: 'welcome', title: 'Welcome to Autopilot', art: welcome,
    text: 'You write your message as usual. Autopilot picks the model and the effort for it, so you get a good answer without wasting tokens. Press Next to see how it works.' },
  { key: 'switch', title: 'Turn it on and off', art: onOff,
    text: 'To turn it off, press the switch at the top left. That gives you normal Claude in this chat only. Press it again to turn Autopilot back on.' },
  { key: 'pick', title: 'It picks the model for you', art: choose,
    text: 'You do not press anything here. A quick change gets a light setting and a hard job gets a strong one. The card with the crab always shows what is running and why.' },
  { key: 'limits', title: 'Watch your limits', art: limits,
    text: 'These bars match the Claude app. The line under them is how much Claude re-reads for each message: the longer the chat, the more it costs.' },
  { key: 'effort', title: 'Set a ceiling', art: effort,
    text: 'Press Max effort and choose the most thinking Autopilot may use. A lower ceiling saves tokens. Press Minimize to shrink the bar to one line.' },
  { key: 'lock', title: 'Want one model? Lock it', art: lockIt,
    text: 'Type ?fable, ?opus, ?sonnet or ?haiku in the message box and send it to keep that model in this chat. Send ?on to let Autopilot pick again.' },
  { key: 'swarm', title: 'Big jobs become a swarm', art: swarm,
    text: 'When a job splits into separate parts, Opus plans it, Sonnet helpers do the parts together, and Opus checks the result. It starts by itself, or type /swarm and the job.' },
  { key: 'settings', title: 'Everything else is in Settings', art: settings,
    text: 'Press the gear under the bar. Settings slides out of the bar, with its sections on the left. Press the ? beside the gear to play this tour again. That is all: press Done.' },
]

// The tour's button on the desktop: a circle with a ? in it. When the tour is finished the ? alone warms to a soft orange and back, three times,
// then rests; `glow` makes each showing a picture of its own, so a second one starts from the first pulse. Reduced motion: it stays warm until GLOW_MS.
export const ASK_W = 22, ASK_H = 28, GLOW_MS = 5_000
export const askSvg = (glow?: number) => `<svg xmlns="http://www.w3.org/2000/svg"${glow ? ` id="g${Math.round(glow)}"` : ''} width="${ASK_W}" height="${ASK_H}" viewBox="0 0 ${ASK_W} ${ASK_H}"><style>${ASK_STYLE}${glow ? `
.g{animation:g 1.5s ease-in-out .3s 3 both}@keyframes g{0%,100%{opacity:0}50%{opacity:1}}
@media (prefers-reduced-motion: reduce){.g{animation:none}}` : ''}</style>${ask(ASK_W / 2, ASK_H / 2)}${glow ? `<filter id="b" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.3"/></filter>
<g class="g" transform="translate(${ASK_W / 2} ${ASK_H / 2})"><g opacity=".25" filter="url(#b)">${askMark('#e8935f')}</g><g opacity=".55">${askMark('#e8935f')}</g></g>` : ''}</svg>`
