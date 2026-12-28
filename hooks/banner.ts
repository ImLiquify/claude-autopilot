// The banner above the prompt as one SVG card (desktop app): model chip, then two usage rings.
// Plain strings, theme-aware through prefers-color-scheme, zero tokens.

import type { ApView } from '../types'
import * as L from './logic'

export type Meter = { label: string; pct?: number; sub: string }
export type Chip = { title: string; sub: string; locked: boolean } // locked: by the person (?fable), not Autopilot staying on a model

const W = 730
const H = 72
export const FONT = `font-family="Segoe UI Variable, Segoe UI, system-ui, -apple-system, sans-serif"`
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
const tone = (p: number) => (p >= 85 ? '#e5484d' : p >= 65 ? '#f0a43a' : '#d97757')

export const STYLE = `<style>
.card{fill:#fbfaf7;stroke:#e6e1d6}.t1{fill:#26241f}.t2{fill:#6f6b62}.trkf{fill:#ebe6dc}.div{stroke:#e6e1d6}.trk{stroke:#ebe6dc}
@media (prefers-color-scheme: dark){.card{fill:#262522;stroke:#38362f}.t1{fill:#efede7}.t2{fill:#a8a49a}.trkf{fill:#3a3833}.div{stroke:#38362f}.trk{stroke:#3a3833}}
.num{font-variant-numeric:tabular-nums}
.lid{animation:blink 4s infinite}
.look{animation:look 6s step-end infinite}.lt{animation:lt 6s step-end infinite}.lb{animation:lb 6s step-end infinite}
.bob{animation:bob 1.2s ease-in-out infinite}.tap{animation:tap .3s steps(1) infinite}
.d1,.d2,.d3{animation:dot 1.2s infinite}.d2{animation-delay:.2s}.d3{animation-delay:.4s}
.z{animation:zz 3s ease-out infinite backwards}.z2{animation-delay:1s}.z3{animation-delay:2s}
.nt{animation:nt 2.4s ease-out infinite backwards}.nt2{animation-delay:.8s}.nt3{animation-delay:1.6s}
@keyframes blink{0%,92%,100%{opacity:0}95%{opacity:1}}
@keyframes look{0%{transform:translateX(0)}18%{transform:translateX(-1px)}38%{transform:translateX(0)}50%{transform:translateX(1px)}70%{transform:translateX(0)}}
@keyframes lt{0%{opacity:0}84%{opacity:1}88%{opacity:0}}
@keyframes lb{0%{opacity:0}85%{opacity:1}87%{opacity:0}}
@keyframes bob{50%{transform:translateY(-1px)}}
@keyframes tap{50%{transform:translateY(1px)}}
@keyframes dot{0%,100%{opacity:.2}50%{opacity:1}}
@keyframes zz{0%{opacity:0;transform:translate(0,0)}25%,70%{opacity:1}100%{opacity:0;transform:translate(.4px,-.6px)}}
@keyframes nt{0%{opacity:0;transform:translate(0,0)}20%,65%{opacity:1}100%{opacity:0;transform:translate(1.2px,-.9px)}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>`

// The pixel Claude crab, drawn once on its own canvas of whole blocks and only scaled: the full card and the
// minimized strip show the same drawing and the same animation, at two sizes.
// The canvas is CANVAS_W x CANVAS_H blocks; the body starts TOP blocks down, leaving room above for headphones, ropes and Zs.
// Idle: the lid is shut, the eyes look left, then right, then it blinks; now and then it plays (an activity, see L.ACTS).
// Asleep: eyes shut, Zs float up. Thinking: the lid is open and it watches the screen. Working: it crouches and types.
// Every block sits on whole units, so a block is u pixels. Keep u = 4 (full) and 3.2 (minimized): at 125% Windows scaling
// both are whole screen pixels (5 and 4), and 4 is whole at every scale; otherwise eyes and legs round unevenly.
// The eyes stay at least a block inside the body, even when they look aside: at the edge they melt into the background.
export type Pose = 'idle' | 'think' | 'work' | 'sleep' | L.Act
type Px = [number, number, number, number][]
export const CANVAS_W = 23
export const CANVAS_H = 12
const TOP = 4
const CLAY = '#d97757', INK = '#1f1e1b', GREY = '#8a867c', WOOD = '#a0582c', DARK = '#3b2417'
const px = (list: Px, fill = CLAY, attrs = '') => list.map(([x, y, w, h]) => `<rect${attrs} x="${x}" y="${y}" width="${w}" height="${h}"${fill && ` fill="${fill}"`}/>`).join('')
const BODY: Px = [[8, 0, 8, 6]]
const ARM_L: Px = [[6, 2, 2, 2]], ARM_R: Px = [[16, 2, 2, 2]]
const LEGS: Px = [[8, 6, 1, 2], [10, 6, 1, 2], [13, 6, 1, 2], [15, 6, 1, 2]]
const EYES: Px = [[10, 1, 1, 2], [13, 1, 1, 2]]
// A blink is a body-coloured lid over each eye (top half, then all of it): the app's renderer squashed eyes scaled about their centre.
const blink = (eyes: Px) => px(eyes, CLAY, ' opacity="0" class="lid"')
type Look = { arms?: Px; eyes?: string; legs?: Px; back?: string; front?: string; dy?: number }
const crab = (o: Look = {}) => {
  const art = `${o.back ?? ''}${px(o.legs ?? LEGS)}${px(BODY)}${px(o.arms ?? [...ARM_L, ...ARM_R])}${o.eyes ?? px(EYES, INK) + blink(EYES)}${o.front ?? ''}`
  return o.dy ? `<g transform="translate(0 ${o.dy})">${art}</g>` : art
}

// A flip-book: one frame shows at a time, each for ms. Frame 0 alone stays up when motion is reduced.
const flip = (name: string, ms: number, frames: string[]) => {
  const n = frames.length, s = (k: number) => `${+(k * ms / 1000).toFixed(3)}s`
  const css = `<style>@keyframes ${name}{0%{opacity:1}${+(100 / n).toFixed(3)}%,100%{opacity:0}}${frames.map((_, i) => `.${name}${i}{animation:${name} ${s(n)} step-end ${s(i)} infinite}`).join('')}</style>`
  return css + frames.map((f, i) => `<g class="${name}${i}"${i ? ' opacity="0"' : ''}>${f}</g>`).join('')
}

// Props (laptop, guitar, controller, rope, balls, notes) are drawn as shapes, then filled in on a grid of half blocks: boxy
// like the crab, but fine enough for a real guitar and a real controller. Each half block takes the colour of the last shape
// over its centre; a run of one colour along a row becomes part of one path. The crab itself stays in whole blocks.
const G = .5
type P = [number, number]
type At = (x: number, y: number) => P
type Sh = { c: string; box: [number, number, number, number]; hit: (x: number, y: number) => boolean }
const same: At = (x, y) => [x, y]
const poly = (pts: P[], c: string): Sh => ({
  c, box: [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))],
  hit: (x, y) => {
    let k = false
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) k = !k
    }
    return k
  },
})
const box = (x: number, y: number, w: number, h: number, c: string, at = same) => poly([at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], c)
const ell = (cx: number, cy: number, rx: number, ry: number, c: string, at = same) =>
  poly(Array.from({ length: 32 }, (_, i) => at(cx + rx * Math.cos(i * Math.PI / 16), cy + ry * Math.sin(i * Math.PI / 16))), c)
// A line at least a half block thick: the half blocks whose centres lie within it, a staircase on a slant.
const seg = (x1: number, y1: number, x2: number, y2: number, c: string, w = G): Sh => {
  const r = Math.max(w, G) / 2, dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy
  return {
    c, box: [Math.min(x1, x2) - r, Math.min(y1, y2) - r, Math.max(x1, x2) + r, Math.max(y1, y2) + r],
    hit: (x, y) => { const t = L ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L)) : 0; return Math.hypot(x - x1 - t * dx, y - y1 - t * dy) <= r + 1e-9 },
  }
}
// A curve through control points (quadratic or cubic), as short lines.
const curve = (p: P[], c: string, w = G): Sh[] => {
  const at = (t: number): P => p.length === 3
    ? [(1 - t) ** 2 * p[0]![0] + 2 * (1 - t) * t * p[1]![0] + t * t * p[2]![0], (1 - t) ** 2 * p[0]![1] + 2 * (1 - t) * t * p[1]![1] + t * t * p[2]![1]]
    : [(1 - t) ** 3 * p[0]![0] + 3 * (1 - t) ** 2 * t * p[1]![0] + 3 * (1 - t) * t * t * p[2]![0] + t ** 3 * p[3]![0],
       (1 - t) ** 3 * p[0]![1] + 3 * (1 - t) ** 2 * t * p[1]![1] + 3 * (1 - t) * t * t * p[2]![1] + t ** 3 * p[3]![1]]
  return Array.from({ length: 24 }, (_, i) => { const a = at(i / 24), b = at((i + 1) / 24); return seg(a[0], a[1], b[0], b[1], c, w) })
}
// One half block, centred on the grid cell that holds (x, y).
const dot = (x: number, y: number, c: string) => box(Math.floor(x / G) * G, Math.floor(y / G) * G, G, G, c)
const pixels = (shapes: Sh[], attrs = '') => {
  if (!shapes.length) return ''
  const i0 = Math.floor(Math.min(...shapes.map(s => s.box[0])) / G), i1 = Math.ceil(Math.max(...shapes.map(s => s.box[2])) / G)
  const j0 = Math.floor(Math.min(...shapes.map(s => s.box[1])) / G), j1 = Math.ceil(Math.max(...shapes.map(s => s.box[3])) / G)
  const d = new Map<string, string>()
  for (let j = j0; j < j1; j++) {
    let run = '', from = 0
    const end = (i: number) => { if (run !== '') d.set(run, (d.get(run) ?? '') + `M${from * G} ${j * G}h${(i - from) * G}v${G}h${-(i - from) * G}z`) }
    for (let i = i0; i <= i1; i++) {
      const x = (i + .5) * G, y = (j + .5) * G
      let c = ''
      if (i < i1) for (const s of shapes) if (x >= s.box[0] && x <= s.box[2] && y >= s.box[1] && y <= s.box[3] && s.hit(x, y)) c = s.c || ' '
      if (c !== run) { end(i); run = c; from = i }
    }
  }
  return [...d].map(([c, p]) => `<path${attrs} d="${p}"${c.trim() ? ` fill="${c}"` : ''}/>`).join('')
}
// A point turned by deg about (ox, oy).
const turn = (ox: number, oy: number, deg: number): At => (x, y) => {
  const a = deg * Math.PI / 180
  return [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)]
}
// A laptop on the ground, switched off: a two-tone base; the lid leans far back from the hinge, or lies shut on the base.
const laptop = (open: boolean) => {
  const base = [box(2, 7, 5, .5, '#a6a196'), box(2, 7.5, 5, .5, '#6f6b62')]
  return pixels(open ? [...base, box(2.25, 6.55, 3.8, .9, GREY, turn(2.25, 7, -124))] : [box(2, 6.5, 5, .5, GREY), ...base])
}
// An eighth note (a head, a stem, a flag) that drifts up and off to the side and fades, in the muted text colour.
const note = (x: number, y: number, i: number) =>
  `<g class="t2 nt nt${i}">${pixels([box(x, y, 1, .5, ''), box(x - .5 + 1, y - .5, .5, .5, ''), box(x, y - .5, .5, .5, ''), box(x + .5, y - 2.5, .5, 2, ''), box(x + 1, y - 2.5, .5, .5, ''), box(x + 1.5, y - 2, .5, .5, '')])}</g>`

// Guitar: a pixel acoustic guitar drawn by hand in half blocks, held level across the belly. The body is a figure eight (a big
// lower bout, a narrow waist, a smaller upper bout with the sound hole) so it reads as a guitar, not a round banjo. The neck
// runs straight to a headstock with pegs. The hands are a shade darker than the crab, so on the guitar they read as hands and
// not as holes: fingers on the neck, and a strumming hand by the sound hole that sweeps across the string. A foot taps.
const guitar = () => {
  const RIM = '#5a2f14', TOP = '#efc27a', NECK = '#3b2417', HAND = '#b25d41'
  const span: P[] = [[3, 6], [1, 8], [0, 9], [0, 9], [0, 9], [1, 8], [2, 7], [2, 7], [1, 8], [1, 8], [1, 8], [1, 8], [2, 7], [3, 6]] // top and bottom row of each body column
  const cells: [number, number, string][] = []
  span.forEach(([t, b], c) => { for (let r = t; r <= b; r++) cells.push([c, r, c === 0 || c === span.length - 1 || r === t || r === b ? RIM : TOP]) })
  for (const r of [3, 4, 5, 6]) cells.push([3, r, NECK]) // bridge
  for (const r of [3, 4, 5]) cells.push([8, r, '#2a160c'], [9, r, '#2a160c']) // sound hole
  for (let c = 14; c < 26; c++) cells.push([c, 4, NECK], [c, 5, NECK])
  for (let c = 4; c < 26; c++) cells.push([c, 4, '#cfc6b4']) // the strings
  for (let c = 26; c < 29; c++) for (let r = 3; r <= 6; r++) if (c < 28 || (r > 3 && r < 6)) cells.push([c, r, '#5a3320']) // headstock, tapered
  for (const [c, r] of [[26, 2], [27, 2], [26, 7], [27, 7]]) cells.push([c, r, '#d8d2c4']) // tuning pegs
  for (const c of [20, 22]) cells.push([c, 3, HAND], [c, 4, HAND]) // fingers on the neck
  const at = (cs: [number, number, string][]) => pixels(cs.map(([c, r, col]) => box(2.5 + c * G, 3 + r * G, G, G, col)))
  const still = `${px(LEGS.slice(0, 3))}${px(BODY)}${px(EYES, INK)}${blink(EYES)}${at(cells)}`
  const hand = (r: number) => at([[10, r, HAND], [11, r, HAND], [10, r + 1, HAND], [11, r + 1, HAND]])
  const frame = (down: boolean) => hand(down ? 5 : 2) + px([down ? [15, 6, 1, 1] : [15, 6, 1, 2]])
  return still + flip('gtr', 250, [frame(false), frame(true)]) + note(17, .5, 1) + note(18, -1, 2) + note(19, -2.5, 3)
}

// Games: headphones, a real controller (d-pad, two sticks, four coloured buttons) held in both hands, and a small screen on
// the left where two stick figures fight, a punch then a kick, the button that was pressed lighting up.
const games = () => {
  const phones = pixels([...curve([[7.25, 2.25], [12, -3], [16.75, 2.25]], GREY), ell(7, 2.5, 1, 1.5, '#4a8fe7'), ell(17, 2.5, 1, 1.5, '#4a8fe7')])
  const btn: P[] = [[14.25, 4.25], [14.75, 4.75], [14.25, 5.25], [13.75, 4.75]]
  const btnC = ['#f0a43a', '#e5484d', '#3fb950', '#4a8fe7']
  const pad = pixels([
    ell(9, 5.5, 1.1, 1.3, '#2c2b28'), ell(15, 5.5, 1.1, 1.3, '#2c2b28'), box(8.5, 3.5, 7, 2.5, '#3a3935'),
    box(9, 4.5, 1.5, .5, '#d6d1c6'), box(9.5, 4, .5, 1.5, '#d6d1c6'),
    box(11, 5, 1, 1, '#14130f'), box(12.5, 5, 1, 1, '#14130f'), dot(11.25, 5.25, '#6f6b62'), dot(12.75, 5.25, '#6f6b62'),
    ...btn.map(([x, y], i) => dot(x, y, btnC[i]!)),
  ])
  const screen = pixels([box(0, 1.5, 6.5, 5, '#55534d'), box(.5, 2, 5.5, 4, '#14130f'), box(.5, 5.5, 5.5, .5, '#2c2b28'), box(2, 6.5, 2.5, .5, '#55534d'), box(1.5, 7, 3.5, .5, '#55534d')])
  type O = { punch?: boolean; kick?: boolean; hit?: boolean; dir: 1 | -1 }
  // A pixel stick figure standing on the screen's floor, six half blocks tall, facing dir: a head, arms, a body, two legs.
  // A punch stretches the front arm out, a kick the front leg; a hit knocks the head back.
  const fig = (x: number, c: string, o: O) => {
    const d = o.dir, cells: P[] = [[o.hit ? -d : 0, 0], [-1, 1], [0, 1], [1, 1], [0, 2], [0, 3], [-1, 4], [-1, 5]]
    if (o.punch) cells.push([2 * d, 1], [3 * d, 1])
    cells.push(...(o.kick ? [[d, 3], [2 * d, 3], [3 * d, 3]] as P[] : [[1, 4], [1, 5]] as P[]))
    return pixels(cells.map(([i, j]) => box(x + i * G, 2.5 + j * G, G, G, c)))
  }
  const red = '#e5484d', blue = '#4a8fe7'
  const fights = [
    fig(2, red, { dir: 1 }) + fig(4.5, blue, { dir: -1 }),
    fig(2, red, { dir: 1, punch: true }) + fig(4.5, blue, { dir: -1, hit: true }),
    fig(2, red, { dir: 1 }) + fig(4.5, blue, { dir: -1 }),
    fig(2, red, { dir: 1, hit: true }) + fig(4.5, blue, { dir: -1, kick: true }),
  ]
  const lit = btn.map(([x, y]) => `<g transform="translate(1 0)">${pixels([dot(x, y, '#ffffff')], ' opacity=".85"')}</g>`)
  const still = `${screen}<g transform="translate(1 0)">${crab({ arms: [[6, 3, 2, 3], [16, 3, 2, 3]], front: phones + pad })}</g>`
  return still + flip('pad', 300, fights.map((f, i) => f + lit[i]))
}

// Jump rope: red handles in the hands; the rope swings over the head, past the front, under the feet (the crab in the air),
// then behind.
const rope = () => {
  const ends = pixels([box(4.5, 2.5, 1, 2, '#e5484d'), box(18.5, 2.5, 1, 2, '#e5484d')])
  const r = (p: P[], c = GREY) => pixels(curve(p, c))
  const over = r([[5.25, 3.25], [3, -6.4], [21, -6.4], [18.75, 3.25]]), front = r([[5.25, 4.25], [12, 7.25], [18.75, 4.25]])
  const under = r([[5.25, 4.25], [4.4, 12], [19.6, 12], [18.75, 4.25]]), behind = r([[5.25, 3.25], [12, -.75], [18.75, 3.25]], '#6f6b62')
  return flip('rope', 200, [crab({ front: over + ends }), crab({ front: front + ends, dy: -1 }), crab({ front: under + ends, dy: -2 }), crab({ back: behind, front: ends, dy: -1 })])
}

// Juggling: three balls (a highlight top left) loop up from one hand, high over the head to the other, and back low in front.
const juggle = () => {
  const N = 12, snap = (v: number) => Math.round(v / G) * G
  const at = (t: number): P => t < .7
    ? [6.8 + 10.4 * t / .7, 1.6 - 5.2 * Math.sin(Math.PI * t / .7)]
    : [17.2 - 10.4 * (t - .7) / .3, 1.6 + 1.8 * Math.sin(Math.PI * (t - .7) / .3)]
  const ball = (c: string, [x, y]: P) => [box(snap(x) - .5, snap(y) - .5, 1, 1, c), box(snap(x) - .5, snap(y) - .5, .5, .5, '#ffffff')]
  const balls = ['#e5484d', '#f0a43a', '#4a8fe7']
  return flip('jug', 130, Array.from({ length: N }, (_, f) => crab({
    arms: f % 2 ? [[6, 2, 2, 2], [16, 1, 2, 2]] : [[6, 1, 2, 2], [16, 2, 2, 2]],
    front: pixels(balls.flatMap((c, b) => ball(c, at(((f + b * N / 3) % N) / N)))),
  })))
}
const ACTS: Record<L.Act, () => string> = { guitar, games, rope, juggle }

const mascot = (pose: Pose) => {
  let art: string
  if (pose === 'work') {
    // Crouched at the keys: eyes slide toward the screen, the near arm taps.
    const eyes: Px = [[9, 2, 1, 2], [12, 2, 1, 2]]
    art = `${laptop(true)}${px(LEGS)}<g transform="translate(0 1)">${px(BODY)}${px(ARM_R)}${px(eyes, INK)}${blink(eyes)}<g class="tap">${px([[6, 3, 2, 2]])}</g></g>`
  } else if (pose === 'think') {
    const eyes: Px = [[9, 2, 1, 2], [12, 2, 1, 2]]
    art = `${laptop(true)}${px(LEGS)}<g class="bob">${px(BODY)}${px([...ARM_L, ...ARM_R])}${px(eyes, INK)}${blink(eyes)}</g>${[13, 15, 17].map((x, i) => px([[x, -2, 1, 1]], CLAY, ` class="d${i + 1}"`)).join('')}`
  } else if (pose === 'sleep') {
    // Eyes shut (a line each); z, z, Z rise up and to the right of the head, one after another.
    const zs = ([[17, 1.2, 2, 'z'], [18.6, -0.3, 2.6, 'z'], [20.2, -1.6, 3.2, 'Z']] as const)
      .map(([x, y, s, c], i) => `<text class="t2 z z${i + 1}" x="${x}" y="${y}" font-size="${s}" font-weight="700" ${FONT}>${c}</text>`).join('')
    art = `${laptop(false)}${crab({ eyes: px([[9, 2, 2, 1], [13, 2, 2, 1]], INK) })}${zs}`
  } else if (pose === 'idle') {
    // The eyes look left, then right, then blink.
    const lid = (row: number, cls: string) => px([[10, row, 1, 1], [13, row, 1, 1]], CLAY, ` opacity="0" class="${cls}"`)
    art = `${laptop(false)}${crab({ eyes: `<g class="look">${px(EYES, INK)}${lid(1, 'lt')}${lid(2, 'lb')}</g>` })}`
  } else art = ACTS[pose]()
  return `<g transform="translate(0 ${TOP})">${art}</g>`
}
// The canvas placed with its top-left corner at (x, y), each block u pixels.
export const robot = (x: number, y: number, pose: Pose, u: number) =>
  `<g transform="translate(${x} ${y}) scale(${u})" shape-rendering="crispEdges">${mascot(pose)}</g>`

const lockIcon = (x: number, y: number) => `<g transform="translate(${x} ${y})" fill="none" stroke="#d97757" stroke-width="1.6" stroke-linecap="round">
<rect x="0.8" y="5" width="9.4" height="7.4" rx="2" fill="#d97757" stroke="none"/><path d="M2.8 5V3.4a2.7 2.7 0 0 1 5.4 0V5"/></g>`

// One usage row on a baseline: label, a thin bar, the percent right-aligned in tabular digits, then when it resets.
const bar = (y: number, m: Meter) => {
  const p = Math.max(0, Math.min(100, m.pct ?? 0))
  const fill = m.pct === undefined || p === 0 ? '' : `<rect x="108" y="${y - 8}" width="${Math.max(6, p).toFixed(1)}" height="6" rx="3" fill="${tone(p)}"/>`
  return `<text class="t2" x="16" y="${y}" font-size="12" font-weight="500" ${FONT}>${esc(clip(m.label, 15))}</text>
<rect class="trkf" x="108" y="${y - 8}" width="100" height="6" rx="3"/>${fill}
<text class="t1 num" x="246" y="${y}" text-anchor="end" font-size="12.5" font-weight="600" ${FONT}>${m.pct === undefined ? '…' : `${Math.round(p)}%`}</text>
<text class="t2 num" x="256" y="${y}" font-size="11.5" ${FONT}>${esc(clip(m.sub, 18))}</text>`
}

// Two cards of one width, not one: the row wraps, so a narrow chat column (a side panel open, the VS Code sidebar) stacks
// them as an even column instead of cutting one off, and below one card's width both shrink alike.
// The app keeps room for a picture before it has loaded only if it is told the size: without it the bar comes back empty, then grows.
export const CARD_W = (W - 8) / 2, CARD_H = H
const card = (w: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}">${STYLE}
<rect class="card" x="0.5" y="0.5" width="${w - 1}" height="${H - 1}" rx="14"/>
${body}
</svg>`
export const bannerSvg = (chip: Chip, session: Meter, week: Meter, tokens: string, pose: Pose = 'idle'): [chip: string, usage: string] => {
  const sub = chip.locked ? `${lockIcon(96, 39)}<text class="t2" x="111" y="50" font-size="12" ${FONT}>${esc(clip(chip.sub, 30))}</text>`
    : `<text class="t2" x="96" y="50" font-size="12" ${FONT}>${esc(clip(chip.sub, 32))}</text>`
  return [
    card(CARD_W, `${robot(12, (H - (CANVAS_H - TOP) * 4) / 2 - TOP * 4, pose, 4)}
<text class="t1" x="96" y="32" font-size="15" font-weight="600" letter-spacing="-0.15" ${FONT}>${esc(clip(chip.title, 22))}</text>
${sub}`),
    card(CARD_W, `${bar(22, session)}
${bar(40, week)}
<text class="t2 num" x="16" y="58" font-size="11.5" ${FONT}>${esc(clip(tokens, 60))}</text>`),
  ]
}

// Minimized: one row that never wraps. Every piece is a picture of a known size (the app keeps its place while it loads, so the row
// does not jump), MINI_H tall with its text on one baseline and its bar on the middle, so a row that centres them lines them all up.
export type Pic = { source: string; width: number; height: number }
export const MINI_H = 24
const MINI_BASE = 16
const mini = (w: number, body: string, h = MINI_H): Pic => {
  const width = Math.ceil(w * 10) / 10
  return { source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}">${STYLE}${body}</svg>`, width, height: h }
}
// How wide a text is drawn, near enough (Segoe UI semibold, in ems): a picture cannot measure its text, and a guess per letter count leaves uneven gaps.
const EM: [RegExp, number][] = [[/[ijl. ]/, 0.27], [/[frtIJ-]/, 0.38], [/[mMW…]/, 0.92], [/[w%]/, 0.82], [/[EFLS]/, 0.52], [/[A-Z]/, 0.68]]
const textW = (s: string, size: number) => [...s].reduce((sum, c) => sum + (EM.find(([re]) => re.test(c))?.[1] ?? 0.57), 0) * size + 1
const word = (cls: string, x: number, s: string, size = 12) =>
  `<text class="${cls}" x="${+x.toFixed(1)}" y="${MINI_BASE}" font-size="${size}" font-weight="${cls === 't2' ? 500 : 600}" ${FONT}>${esc(s)}</text>`

// The same canvas as the full card on 3.2px blocks (4 screen pixels at 125% Windows scaling). The crab stands in the lower part of it:
// MINI_CRAB_H is the crab alone, and the room above it (headphones, ropes, Zs) hangs over the row, into the bar's own padding.
const MINI_U = 3.2
export const MINI_CRAB_H = (CANVAS_H - TOP) * MINI_U
export const miniCrab = (pose: Pose = 'idle'): Pic => mini(CANVAS_W * MINI_U, robot(0, 0, pose, MINI_U), +(CANVAS_H * MINI_U).toFixed(1))

export const miniTitle = (title: string, locked = false): Pic => {
  const t = clip(title, 24), x = locked ? 16 : 0
  return mini(x + textW(t, 13), `${locked ? lockIcon(0, 5) : ''}${word('t1', x, t, 13)}`)
}

export const miniMeter = (m: Meter, bar = true): Pic => {
  const p = Math.max(0, Math.min(100, m.pct ?? 0)), pct = m.pct === undefined ? '…' : `${Math.round(p)}%`
  const bx = textW(m.label, 12) + 7, x = bar ? bx + 68 : bx - 2
  const track = !bar ? '' : `<rect class="trkf" x="${bx.toFixed(1)}" y="9" width="60" height="6" rx="3"/>${m.pct === undefined || p === 0 ? '' : `<rect x="${bx.toFixed(1)}" y="9" width="${Math.max(6, p * 0.6).toFixed(1)}" height="6" rx="3" fill="${tone(p)}"/>`}`
  return mini(x + textW(pct, 12), `${word('t2', 0, m.label)}${track}${word('t1 num', x, pct)}`)
}

// "Lifetime 10.6B tokens": the word muted, the number strong.
export const miniTokens = (tokens: string): Pic => {
  const [first, ...rest] = tokens.split(' '), num = clip(rest.join(' '), 18), x = textW(first!, 12) + 4
  return mini(x + textW(num, 12), `${word('t2', 0, first!)}${word('t1 num', x, num)}`)
}

export const MINI_DIVIDER = mini(1, '<line class="div" x1="0.5" y1="5" x2="0.5" y2="19" stroke-width="1"/>')
// Expand: a drawn chevron, because the ▴ letter sits below the middle of its line.
export const MINI_EXPAND = mini(22, '<path d="M7 14l4-4 4 4" fill="none" stroke="#8a8780" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>')

// The bell: how many other chats wait, on a red badge. Put away, it has a line through it and the badge stays, so the number is never missed. `ring`,
// the newest notice, makes it swing once: with another one its picture is a new one, and starts again. The bell is in the very middle of a square, so
// the circle that lights up under the pointer sits evenly around it; the badge stands off its shoulder, over the corner, and hides none of its shape.
export const BELL_W = 28
export const BELL_SEAT = 24 / 7.5 // columns it takes in the row: its circle reaches a little over that on every side, as the app's own buttons do
const BELL = 'M8 17.6h12M9.7 17.6v-4.7a4.3 4.3 0 0 1 8.6 0v4.7M12.7 20.3a1.4 1.4 0 0 0 2.6 0'
// The number on an icon's top-right corner, and the gap it cuts out of the icon.
const badge = (count: number, fill: string) => {
  const n = count > 9 ? '9+' : String(count), w = count > 9 ? 14 : 11, x = BELL_W - 0.5 - w
  return {
    mask: count ? `<mask id="m"><rect width="${BELL_W}" height="${BELL_W}" fill="#fff"/><rect x="${x - 1.2}" y="-0.7" width="${w + 2.4}" height="13.4" rx="6.7" fill="#000"/></mask>` : '',
    pill: count ? `
<rect x="${x}" y="0.5" width="${w}" height="11" rx="5.5" fill="${fill}"/><text class="num" x="${x + w / 2}" y="9.1" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff" ${FONT}>${n}</text>` : '',
  }
}
export const bellPic = (count: number, hid = false, ring = ''): Pic => {
  const { mask, pill } = badge(count, hid ? '#7d7a73' : '#d2553a') // grey while the notices are put away
  return { width: BELL_W, height: BELL_W, source: `<svg xmlns="http://www.w3.org/2000/svg" width="${BELL_W}" height="${BELL_W}" viewBox="0 0 ${BELL_W} ${BELL_W}"><style>.bell{stroke:#6f6b62}@media (prefers-color-scheme: dark){.bell{stroke:#a8a49a}}
.ring{transform-origin:14px 8px;animation:ring .9s ease-in-out .15s both}@keyframes ring{0%,100%{transform:rotate(0)}18%{transform:rotate(14deg)}38%{transform:rotate(-11deg)}58%{transform:rotate(7deg)}78%{transform:rotate(-3deg)}}
@media (prefers-reduced-motion: reduce){.ring{animation:none}}</style>${mask}
<g${count ? ' mask="url(#m)"' : ''}><g${ring ? ` id="r-${esc(ring)}"` : ''} class="bell${ring ? ' ring' : ''}" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${BELL}"/>${hid ? '<path d="M7.6 7.6l12.8 13"/>' : ''}</g></g>${pill}</svg>` }
}
// The pencil beside it: how many chats hold an unsent message. Blue, as nobody is waiting; a disc behind it while its list is open.
export const PENCIL_BLUE = '#3f78c9'
export const pencilPic = (count: number, isOpen = false): Pic => {
  const { mask, pill } = badge(count, PENCIL_BLUE)
  return { width: BELL_W, height: BELL_W, source: `<svg xmlns="http://www.w3.org/2000/svg" width="${BELL_W}" height="${BELL_W}" viewBox="0 0 ${BELL_W} ${BELL_W}"><style>.pen{stroke:#6f6b62}@media (prefers-color-scheme: dark){.pen{stroke:#a8a49a}}</style>${mask}
<g mask="url(#m)">${isOpen ? '<circle class="lit" cx="14" cy="14" r="14" fill="#8c8c8c" fill-opacity=".22"/>' : ''}<g class="pen" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.4 20l.8-3.4 7.3-7.3a1.8 1.8 0 0 1 2.6 2.6l-7.3 7.3z"/><path d="M15.6 20h4.6"/></g></g>${pill}</svg>` }
}

// What the row has room for, from everything down to the crab with the 5-hour figure. It gives up the least useful thing first:
// the word "tokens", the lifetime count, the little bars, the week, and last the model's name (the crab's alt still says it).
export const MINI_GAP = 1.5 // columns between two pieces
const COLUMN = 7.5 // pixels, about
type MiniPart = { key: string; pic: Pic }
export const miniRow = (chip: Chip, five: Meter, week: Meter, tokens: string, columns: number): { title?: Pic; parts: MiniPart[] } => {
  const title = miniTitle(chip.title, chip.locked)
  const row = (bars: boolean, o: { title?: boolean; week?: boolean; life?: string }) => ({
    title: o.title === false ? undefined : title,
    parts: [
      { key: 'five', pic: miniMeter(five, bars) },
      ...(o.week === false ? [] : [{ key: 'week', pic: miniMeter(week, bars) }]),
      ...(o.life ? [{ key: 'life', pic: miniTokens(o.life) }] : []),
    ],
  })
  const rows = [
    row(true, { life: tokens }), row(true, { life: tokens.replace(/ tokens$/, '') }), row(true, {}),
    row(false, {}), row(false, { week: false }), row(false, { week: false, title: false }),
  ]
  // The crab, the title, the parts with a divider between each two, and Expand, a gap between all of them.
  const wide = (r: (typeof rows)[number]) => {
    const pics = [...(r.title ? [r.title] : []), ...r.parts.map(p => p.pic)], dividers = r.parts.length - 1
    return CANVAS_W * MINI_U + MINI_EXPAND.width + dividers + pics.reduce((sum, p) => sum + p.width, 0) + (pics.length + dividers + 1) * MINI_GAP * COLUMN
  }
  return rows.find(r => wide(r) <= columns * COLUMN) ?? rows[rows.length - 1]!
}

// ---------- What the banner says, from the route and usage state (the terminal draws these as text).
// The model with its version: the one that really answered in this chat, else the version that model last answered with (any chat), else the bare name.
export const shownModel = (v: ApView): string => {
  const want = v.pin ?? (v.route && v.lock === undefined && v.mode !== 'off' ? v.route.family : undefined)
  const used = v.used?.id ?? v.used?.model
  if (want && L.familyOf(v.used?.model) !== want) return v.ids?.[want] ?? want
  const f = L.familyOf(used)
  return used && f && !/\d/.test(used) ? v.ids?.[f] ?? used : used ?? ''
}
// "Opus 5.6 Medium"
export const modelTitle = (v: ApView) => `${L.modelName(shownModel(v))} ${L.effortName(String(v.route?.effort ?? v.used?.effort ?? ''))}`.trim()

export const routeLine = (v: ApView) =>
  v.swarm ? `${v.pin ? '🔒 ' : ''}${modelTitle(v)} · ${L.swarmText(v.swarm)}`
  : v.pin ? `🔒 ${modelTitle(v)} · locked in this chat`
  : v.mode === 'off' ? 'Routing off'
  : v.lock !== undefined ? `${modelTitle(v)} · staying on this model (switching would re-read ${Math.round(v.lock / 1000)}k tokens)`
  : v.route ? `${modelTitle(v)} · ${v.route.reason}`
  : v.used ? modelTitle(v) : 'Waiting for your first message'

// The line under the bar: how to lock a model in this chat, or what is locked and how to go back. The terminal keeps "?" for its own help, so it names /lock.
export const lockHint = (v: ApView, terminal = false) => {
  if (!v.pin) return terminal ? 'Lock a model in this chat: /lock fable, opus, sonnet or haiku' : 'Lock a model in this chat: ?fable ?opus ?sonnet ?haiku'
  // A model saves the whole chat the first time it reads it, so say so when that is a lot.
  const moves = v.used && L.familyOf(v.used.model) !== v.pin && (v.ctx ?? 0) >= 60_000
  return `🔒 ${modelTitle(v)}, locked in this chat. Type ${terminal ? '/lock off' : '?on'} for Autopilot${moves ? `. Your next message makes it read this whole chat once (about ${Math.round(v.ctx! / 1000)}k tokens)` : ''}`
}

// down: the usage reads keep failing. A reading over 10 minutes old is then not shown as if it were current.
const unavailable = (w: L.Window | undefined, now: number, down?: boolean) => !!down && (!w?.at || now - w.at > 600_000)

export const usageText = (label: string, w: L.Window | undefined, now: number, down?: boolean) => {
  if (unavailable(w, now, down)) return `${label} usage unavailable`
  const c = L.current(w, now)
  if (!c) return `${label} …`
  return `${label} ${L.bar(c.pct, 8)} ${Math.round(c.pct)}%${L.ago(c.at, now)}${c.resetsAt ? ` · resets in ${L.resetsIn(c.resetsAt, now)}` : ' · reset'}`
}

export const chipOf = (v: ApView): Chip => {
  const title = modelTitle(v)
  if (v.swarm) return { title, sub: L.swarmText(v.swarm), locked: !!v.pin }
  if (v.pin) return { title, sub: 'locked in this chat', locked: true }
  if (v.mode === 'off') return { title, sub: 'routing off: your own model', locked: false }
  if (v.lock !== undefined) return { title, sub: `staying: a switch re-reads ${Math.round(v.lock / 1000)}k`, locked: false }
  if (v.route) return { title, sub: v.route.reason, locked: false }
  return v.used ? { title, sub: 'your model', locked: false } : { title: 'Autopilot', sub: 'waiting for your first message', locked: false }
}

export const meterOf = (label: string, w: L.Window | undefined, now: number, down?: boolean): Meter => {
  if (unavailable(w, now, down)) return { label, sub: 'usage unavailable' }
  const c = L.current(w, now)
  return { label, pct: c?.pct, sub: !c ? 'loading…' : `${c.resetsAt ? `resets in ${L.resetsIn(c.resetsAt, now)}` : 'reset'}${L.ago(c.at, now)}` }
}


// "Lifetime 9.5B tokens", or with the chat's size "This chat 84k re-read per message · Lifetime 9.5B tokens":
// the number that makes a message cost what it does, so a person sees when a new chat would be cheaper.
export const tokenText = (life: number | undefined, chat?: number) => {
  const f = (n?: number) => (n === undefined ? '…' : n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n))
  return `${chat ? `This chat ${f(chat)} re-read per message · ` : ''}Lifetime ${f(life)} tokens`
}



// ---------- The on/off switch, drawn as a picture (a mod has no HTML or CSS, and a picture takes no press: the Button beside it does).
// From Uiverse.io by SelfMadeSystem - https://uiverse.io/SelfMadeSystem/old-quail-20
// MIT License, Copyright (c) SelfMadeSystem (SelfMadeSystem)
// Same path, stroke and timing (0.5s ease-out); drawn small (1em = 5px), the pill clear with only its outline, and the dot turns green when on. A mod draws no checkbox, so the picture is
// drawn in its state, and after a press (slide) the dot travels from the other side once, as the original's transition.
const SW_EM = 5, SW_H = 2 * SW_EM, SW_PAD = 0.66 * SW_EM, SW_W = SW_H * 212.4992 / 84.4688
// The switch picture's size in CSS pixels: drawn at a fixed size so a redraw never collapses it while it loads.
export const SWITCH_W = Math.round(SW_W + 2 * SW_PAD), SWITCH_H = Math.round(SW_H + 2 * SW_PAD)
const SW_PATH = 'M 42.2496 0 A 42.24 42.24 90 0 0 0 42.2496 A 42.24 42.24 90 0 0 42.2496 84.4688 A 42.24 42.24 90 0 0 84.4992 42.2496 A 42.24 42.24 90 0 0 42.2496 0 A 42.24 42.24 90 0 0 0 42.2496 A 42.24 42.24 90 0 0 42.2496 84.4688 L 170.2496 84.4688 A 42.24 42.24 90 0 0 212.4992 42.2496 A 42.24 42.24 90 0 0 170.2496 0 A 42.24 42.24 90 0 0 128 42.2496 A 42.24 42.24 90 0 0 170.2496 84.4688 A 42.24 42.24 90 0 0 212.4992 42.2496 A 42.24 42.24 90 0 0 170.2496 0 L 42.2496 0'
export const switchSvg = (on: boolean, slide = false) => {
  const k = SW_H / 84.4688
  const from = on ? 0 : 180, to = on ? 180 : 0
  const css = `<style>
.sw-dot{fill:none;stroke:${on ? '#22c55e' : '#a3a3a3'};stroke-width:16;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:136 224;stroke-dashoffset:${to};${slide ? 'animation:sw-move .5s ease-out both;' : ''}}
@keyframes sw-move{from{stroke-dashoffset:${from};stroke:${on ? '#a3a3a3' : '#22c55e'}}to{stroke-dashoffset:${to};stroke:${on ? '#22c55e' : '#a3a3a3'}}}
@media (prefers-reduced-motion:reduce){.sw-dot{animation:none}}
</style>`
  // The original flips the path upside down when checked (scaleY(-1) about its middle), so the dot runs along the other edge.
  const flip = on ? ' translate(0 84.4688) scale(1 -1)' : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SWITCH_W}" height="${SWITCH_H}" viewBox="0 0 ${SWITCH_W} ${SWITCH_H}">${css}<rect x="0.75" y="0.75" width="${SWITCH_W - 1.5}" height="${SWITCH_H - 1.5}" rx="${(SWITCH_H - 1.5) / 2}" fill="none" stroke="#8a8a8a" stroke-width="1.5"/><g transform="translate(${(SWITCH_W - SW_W) / 2} ${(SWITCH_H - SW_H) / 2}) scale(${k})${flip}"><path class="sw-dot" pathLength="360" d="${SW_PATH}"/></g></svg>`
}
