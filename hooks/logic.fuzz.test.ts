// Random checks of the pure rules: thousands of generated inputs each, the same ones every run (a fixed seed).
// Each test states a property that must hold for every input, not one expected answer.
import { expect, test } from 'claude-code/testing'

import * as L from './logic'

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const R = rng(20261207)
const int = (a: number, b: number) => a + Math.floor(R() * (b - a + 1))
const pick = <T>(xs: readonly T[]): T => xs[int(0, xs.length - 1)]!
const CHARS = 'abcXYZ019 _-./\\:@~+!#"\'`()[]<>{}\t\r\néü日😀\x1b'
const str = (max = 40) => Array.from({ length: int(0, max) }, () => pick([...CHARS])).join('')
const word = () => pick(['opus', 'sonnet', 'haiku', 'high', 'xhigh', 'low', 'medium', 'max', 'HARD', 'HEAVY', 'TRIVIAL', 'NORMAL', 'solo', 'worker', 'expert', 'swarm', 'yes', 'ok', 'fix', 'the', 'bug', ''])
const N = 2000

// In four parts, with more time than the usual 5 s: Claude Code 2.1.354 runs these three times slower than 2.1.308 did.
for (const part of [1, 2, 3, 4]) test(`fuzz trimOutput ${part}/4: lossless apart from the collapses it reports, never longer, errors never collapsed`, { timeoutMs: 30_000 }, () => {
  const pool = ['waiting...', 'ok', '', '   ', 'compiled x', 'ERROR: boom', 'npm WARN old', 'Traceback (most recent call last):', '10%\r50%\r100%', '\x1b[32mgreen\x1b[0m', 'a', 'line with trailing   ']
  for (let k = 0; k < N / 4; k++) {
    const lines: string[] = []
    const runs = int(1, 60)
    for (let r = 0; r < runs; r++) {
      const l = R() < 0.6 ? pick(pool) : str(int(1, 80))
      for (let n = int(1, R() < 0.2 ? 400 : 6); n > 0; n--) lines.push(l)
    }
    const text = lines.join(R() < 0.3 ? '\r\n' : '\n')
    const out = L.trimOutput(text)
    expect(out.cut >= 0).toBe(true)
    if (text.length < L.TRIM_MIN) { expect(out).toEqual({ text, cut: 0 }); continue }
    expect(out.text.length <= text.length).toBe(true) // never longer than what it replaces
    if (out.text === text) { expect(out.cut).toBe(0); continue }
    // Expand the notes back: the result must be the input as a terminal shows it (blank runs become one blank line).
    const shown = text.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').split('\n').map(l => (l.includes('\r') ? l.split('\r').filter(Boolean).pop() ?? '' : l).trimEnd())
    const back: string[] = []
    for (const l of out.text.split('\n')) {
      const m = /^… \(the line above repeated (\d+) more times\)$/.exec(l)
      if (m) for (let i = 0; i < Number(m[1]); i++) back.push(back[back.length - 1]!)
      else back.push(l)
    }
    const squeeze = (xs: string[]) => xs.filter((l, i) => !(l.trim() === '' && i > 0 && xs[i - 1] === l))
    expect(squeeze(back)).toEqual(squeeze(shown))
    // An alarm line is never folded into a note.
    const notes = out.text.split('\n').map((l, i, a) => (/^… \(the line above/.test(l) ? a[i - 1] : undefined)).filter(Boolean)
    for (const n of notes) expect(/error|fail|warn|exception|traceback|panic|fatal/i.test(n!)).toBe(false)
    // Running it again changes nothing more.
    expect(L.trimOutput(out.text).text).toBe(out.text)
  }
})

test('fuzz routing words: any answer gives no route or a valid Sonnet/Opus route, never Haiku', () => {
  for (let k = 0; k < N * 2; k++) {
    const answer = Array.from({ length: int(0, 5) }, () => (R() < 0.7 ? word() : str(8))).map(w => (R() < 0.5 ? w.toUpperCase() : w)).join(pick([' ', '\n', ', ', '']))
    const r = L.parseRoute(answer)
    if (!r) continue
    expect(['sonnet', 'opus']).toContain(r.family)
    expect(L.EFFORTS as readonly string[]).toContain(r.effort)
    expect(L.TIERS).toContain(r.tier)
    expect(typeof r.reason).toBe('string')
  }
})

test('fuzz capEffort: never above the ceiling, max becomes xhigh, unknown values pass through', () => {
  const vals = [...L.EFFORTS, 'max', undefined, '', 'turbo']
  for (const e of vals) for (const c of vals) {
    const out = L.capEffort(e, c)
    if (e === 'max') expect(L.EFFORTS as readonly unknown[]).toContain(out)
    const i = L.EFFORTS.indexOf(out as never), ci = L.EFFORTS.indexOf(c as never)
    if (i >= 0 && ci >= 0) expect(i <= ci).toBe(true)
    if (!(L.EFFORTS as readonly unknown[]).includes(e) && e !== 'max') expect(out).toBe(e)
  }
})

test('fuzz +prefix: only a leading +/! word is taken, the rest of the text is kept exactly', () => {
  for (let k = 0; k < N; k++) {
    const head = pick(['', ' ', '  \n', '\t'])
    const sign = pick(['+', '!', '', '-', '++'])
    const w = pick(['opus', 'Sonnet', 'HIGH', 'extra', 'opusx', 'opu', 'max', ''])
    const rest = str(30)
    const sep = pick([' ', '', '\n', ':'])
    const text = head + sign + w + sep + rest
    const p = L.parsePrefix(text)
    const valid = (sign === '+' || sign === '!') && /^(opus|sonnet|high|extra)$/i.test(w) && !/^\w/.test(sep + rest)
    if (!valid) { expect(p).toEqual({ text }); continue }
    expect(p.force).toBe(`!${w.toLowerCase()}`)
    expect(text.endsWith(p.text)).toBe(true)
    expect(p.text).toBe(p.text.replace(/^\s+/, ''))
    const r = L.forced(p.force!, L.routeFor('NORMAL'))
    expect(['sonnet', 'opus']).toContain(r.family)
  }
})

test('fuzz escalate: every step moves up, and any route stops within three steps', () => {
  const rank = (r: L.Route) => L.RANK[r.family] * 10 + L.EFFORTS.indexOf(r.effort)
  for (const family of ['haiku', 'sonnet', 'opus'] as const) for (const effort of L.EFFORTS) {
    let r: L.Route | null = { family, effort, tier: 'NORMAL', reason: 'x' }
    let steps = 0
    while (r) {
      const next: L.Route | null = L.escalate(r, 'why')
      if (next) { expect(rank(next) > rank(r)).toBe(true); expect(next.escalated).toBe(true) }
      r = next
      expect(++steps <= 4).toBe(true)
    }
  }
})

test('fuzz usage readings: merge picks one of the two, the newest endpoint reading always wins, and order of a tie-free pair does not matter', () => {
  const base = Date.parse('2026-10-19T00:00:00Z')
  const win = (): L.Window => ({ pct: int(0, 100), resetsAt: R() < 0.15 ? undefined : new Date(base + int(0, 3) * 5 * 3600_000 + int(-30, 30) * 1000).toISOString(), at: R() < 0.1 ? undefined : base + int(0, 50) * 1000, api: R() < 0.4 }), app = (w: L.Window) => ({ ...w, api: true, app: true, at: base })
  for (let k = 0; k < N * 2; k++) {
    const a = win(), b = win()
    const m = L.merge(a, b)
    expect(m === a || m === b).toBe(true)
    const ta = a.at ?? 0, tb = b.at ?? 0
    if (a.api && !b.api && ta >= tb) expect(m).toBe(a)
    if (b.api && !a.api && tb >= ta) expect(m).toBe(b)
    if (a.api && b.api && ta !== tb) expect(m).toBe(ta > tb ? a : b)
    if (!a.api && !b.api && ta !== tb && a.pct !== b.pct) expect(L.merge(b, a)).toBe(m)
    if (!b.api) { const x = app(a); expect([L.merge(x, b), L.merge(b, x)]).toEqual([x, x]) } // a chat's own figure never moves the app's
    expect(L.merge(a, undefined)).toBe(a)
    expect(L.merge(undefined, b)).toBe(b)
    const now = base + int(0, 20) * 3600_000
    const c = L.current(m, now)
    if (m!.resetsAt && Date.parse(m!.resetsAt) <= now) expect(c).toEqual({ pct: 0 })
  }
})

test('fuzz time and meter text: never NaN or undefined, always the bar width', () => {
  const now = Date.parse('2026-10-19T00:00:00Z')
  for (let k = 0; k < N; k++) {
    const iso = pick([undefined, '', 'garbage', new Date(now + int(-1e8, 1e9)).toISOString()])
    const s = L.resetsIn(iso, now)
    expect(/NaN|undefined/.test(s)).toBe(false)
    expect(/^(\?|now|\d+m|\d+h \d+m|\d+d \d+h)$/.test(s)).toBe(true)
    const at = R() < 0.2 ? undefined : now - int(0, 1e8)
    expect(/NaN|undefined/.test(L.ago(at, now))).toBe(false)
    const w = int(1, 30), pct = pick([int(-50, 150), R() * 100, NaN, Infinity, -Infinity])
    expect([...L.bar(pct, w)].length).toBe(w)
    const side = () => pick([{ n: 0, usd: 0, sec: 0 }, { n: int(1, 1e5), usd: R() * 1e4, sec: R() * 1e6 }])
    const c = { since: int(1, 2e12), before: [side(), side(), side()], now: [side(), side(), side()] }
    expect(/NaN|undefined|Infinity/.test(JSON.stringify(L.compareRows(c)) + L.compareNote(c))).toBe(false)
  }
})

test('fuzz the lock words: only ?fable, ?opus, ?sonnet, ?haiku, ?on and ?model count, and the rest of the message is never changed', () => {
  for (let k = 0; k < N; k++) {
    const word = pick(['fable', 'opus', 'sonnet', 'haiku']), odd = [...word].map(c => (R() < 0.5 ? c.toUpperCase() : c)).join('')
    const rest = pick(['', 'plan my launch', 'fix a.ts\nthen b.ts', '?on is a word', '/run it', '+high do it'])
    const ask = L.parseLock(`${pick(['', ' ', '\n'])}?${pick(['', 'model '])}${odd}${rest ? pick([' ', '\n', '  ']) : pick(['', ' ', '\n'])}${rest}`, R() < 0.5)
    expect(ask).toEqual({ do: 'lock', family: word, text: rest })
    expect(L.parseLock(`?${odd}${pick(['s', 'x', '?', '!', '.', '-5'])}${rest}`)).toBeUndefined()
    expect(L.parseLock(`${pick(['is ', 'use ', '#', '??', '/'])}?${odd}`)).toBeUndefined()
  }
})

test('fuzz versions: newer is a strict order, and the changelog only lists versions above mine', () => {
  const ver = () => Array.from({ length: int(1, 4) }, () => int(0, 12)).join('.')
  for (let k = 0; k < N; k++) {
    const a = ver(), b = ver(), c = ver()
    expect(L.newer(a, a)).toBe(false)
    expect(L.newer(a, b) && L.newer(b, a)).toBe(false)
    if (L.newer(a, b) && L.newer(b, c)) expect(L.newer(a, c)).toBe(true)
    expect(L.newer(str(5) + 'x', a)).toBe(false)
    const vs = Array.from({ length: int(0, 8) }, ver)
    const md = ['# Changelog', ...vs.flatMap(v => [`## ${pick(['', 'v'])}${v} (date)`, `- change ${v}`, pick(['', '* star', 'text', '  - nested'])])].join(pick(['\n', '\r\n']))
    const mine = ver(), max = int(2, 50)
    const out = L.changesSince(md, mine, max)
    expect(out.length <= max).toBe(true)
    for (const line of out) if (!line.startsWith('…and')) expect(L.newer(line.split(':')[0]!, mine)).toBe(true)
  }
})

test('fuzz skill listing: every plugin name survives, kept lines keep their order, a second trim changes nothing', () => {
  for (let k = 0; k < N; k++) {
    const lines: string[] = []
    const names: string[] = []
    for (let i = int(0, 25); i > 0; i--) {
      const p = pick(['superpowers', 'ui-pro', 'anthropic-skills', 'autopilot', 'cf.x']), n = pick(['build', 'plan', 'a-b', 'x.y', 'deep:inner'])
      if (R() < 0.15) lines.push(pick(['  more text', 'loose line', '', `- ${p}`]))
      else { lines.push(`- ${p}:${n}: ${str(20).replace(/\n/g, ' ')}`); if (p !== 'anthropic-skills' && p !== 'autopilot') names.push(`${p}: ${n}`) }
    }
    const text = lines.join('\n')
    const out = L.trimListing(text)
    if (!names.length) { expect(out).toBe(text); continue }
    for (const n of names) {
      const [p, s] = n.split(': ')
      expect(out.split('\n').some(l => l.startsWith(`- ${p}: `) && l.slice(p!.length + 4).split('; ').some(e => e === s || e.startsWith(`${s} (`)))).toBe(true)
    }
    expect(out.length <= text.length + L.ON_DEMAND_NOTE.length + L.CALL_ONLY_NOTE.length + 200).toBe(true)
    expect(L.trimListing(out)).toBe(out)
  }
})

test('fuzz start texts: plain text with no plugin block is untouched, JSON stays JSON', () => {
  const block = '<EXTREMELY_IMPORTANT>\nYou have superpowers.\nlots\n</EXTREMELY_IMPORTANT>\n'
  for (let k = 0; k < N; k++) {
    const t = str(60).replace(/EXTREMELY|PONYTAIL|Ponytail/g, '')
    expect(L.cutStartTexts(t)).toBe(t)
    const withBlock = t + block + 'tail'
    expect(L.cutStartTexts(withBlock)).toBe(t + 'tail')
    const j = JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: R() < 0.5 ? block : t + block + 'keep' } })
    const cut = L.cutStartTexts(j)
    if (cut) expect(JSON.parse(cut).hookSpecificOutput.additionalContext).toBe(t + 'keep')
    else expect(JSON.parse(j).hookSpecificOutput.additionalContext).toBe(block)
  }
})

test('fuzz pinning: a pin always reads back, unpinning leaves no tag, and the rest of the settings is kept', () => {
  for (let k = 0; k < N; k++) {
    const src = pick(['{ "source": "git", "url": "https://x/y.git" }', '{"source":"github","repo":"ImLiquify/claude-autopilot","ref":"v0.1.0"}', '{\n  "source": "github",\n  "repo": "a/b"\n}'])
    const other = `"other": { "source": { "source": "github", "repo": "z/z", "ref": "${str(5).replace(/[^\w.-]/g, '')}" } }`
    const settings = `{\n  ${R() < 0.5 ? other + ',' : ''}\n  "extraKnownMarketplaces": { "autopilot": { "source": ${src} } }\n}`
    const tag = `v${int(0, 9)}.${int(0, 40)}.${int(0, 9)}`
    const pinned = L.pinSource(settings, tag)
    expect(L.pinnedTag(pinned)).toBe(tag)
    expect(() => JSON.parse(pinned)).not.toThrow()
    const free = L.pinSource(pinned)
    expect(L.pinnedTag(free)).toBeUndefined()
    expect(JSON.parse(free).other).toEqual(JSON.parse(settings).other)
    expect(L.pinnedTag(`{ "x": ${str(10).replace(/[{}]/g, '')} }`)).toBeUndefined()
  }
})

test('fuzz limit warnings: each window warns at most once at 80 and once at 95, never 80 after 95', () => {
  const base = Date.parse('2026-10-19T00:00:00Z')
  for (let k = 0; k < 300; k++) {
    let last: unknown
    const shown: number[] = []
    const resetsAt = new Date(base + int(1, 5) * 3600_000).toISOString()
    for (let i = 0; i < 40; i++) {
      // Readings of one window: the same reset time give or take seconds, the figure only going up.
      const w = { pct: Math.min(100, i * int(1, 5)), resetsAt: new Date(Date.parse(resetsAt) + int(-20, 20) * 1000).toISOString() }
      const out = L.limitWarning(w, last)
      if (out) { shown.push(out.level); last = out.key }
    }
    expect(shown.filter(l => l === 80).length <= 1).toBe(true)
    expect(shown.filter(l => l === 95).length <= 1).toBe(true)
    if (shown.includes(95)) expect(shown.indexOf(80) === -1 || shown.indexOf(80) < shown.indexOf(95)).toBe(true)
    expect(L.limitWarning({ pct: 99 }, undefined)).toBeUndefined()
    expect(L.limitWarning(undefined, undefined)).toBeUndefined()
  }
})

test('fuzz small rules: settings values, follow-ups, notes, home folder, backoff, mascot, tallies', { timeoutMs: 30_000 }, () => {
  for (let k = 0; k < N; k++) {
    for (const c of L.CHOICES) {
      const v = L.choiceValue(c, pick([undefined, null, 'x', -1, 0, 1, 30_000, 60_000, 100_000, 150_000, NaN, c.def]))
      expect(c.options.some(([, n]) => n === v)).toBe(true)
    }
    const t = str(50)
    expect(typeof L.isFollowUp(t)).toBe('boolean')
    expect(typeof L.mentionsFile(t)).toBe('boolean')
    const notes = Array.from({ length: int(0, 3) }, () => `<system-reminder>${str(20).replace(/<\/system-reminder>/g, '')}</system-reminder>${pick(['', '\n', ' '])}`).join('')
    const s = L.splitNotes(notes + t)
    expect(s.head + s.body).toBe(notes + t)
    const home = pick(['C:\\Users\\K', '/home/k', '/Users/k'])
    expect(L.isHome(home.toUpperCase() + pick(['', '/', '\\']), home)).toBe(true)
    expect(L.isHome(home + '\\proj', home)).toBe(false)
    expect(L.isHome('', '')).toBe(false)
    const f = int(-3, 40)
    expect(L.backoff(f) <= 600_000 && L.backoff(f) >= 10_000).toBe(true)
    expect(L.backoff(f + 1) >= L.backoff(f)).toBe(true)
    const prev = pick([undefined, ...L.ACTS])
    expect(L.pickAct(prev, R())).not.toBe(prev)
    expect(L.pickAct(prev, 0.9999999)).not.toBe(prev)
    const st = L.idleStage(int(0, 2 * L.SLEEP_MS))
    expect(st === 'idle' || st === 'sleep' || (typeof st === 'number' && st >= 0)).toBe(true)
    let hand: L.HandTally | undefined
    for (let i = int(1, 9); i > 0; i--) hand = L.tallyHand(hand, R() * 2 - 1)
    expect(hand!.last.length <= 5).toBe(true)
    expect(hand!.paused).toBe(hand!.last.length === 5 && hand!.last.reduce((a, b) => a + b, 0) < 0)
    const u = { input_tokens: int(0, 1e5), output_tokens: int(0, 1e4), cache_read_input_tokens: int(0, 1e6), cache_creation_input_tokens: int(0, 1e5) }
    const h = L.handResult(u, pick(['haiku', 'sonnet', 'opus', 'fable']), pick(['sonnet', 'opus', 'fable']), int(0, 40), int(0, 300_000))
    expect(Number.isFinite(h.saved) && Math.abs(h.saved - (h.solo - h.cost)) < 1e-9).toBe(true)
    expect(L.isFollowUp(pick(['yes', 'ok do it', 'go on', 'thanks!', "sounds good, carry on"]))).toBe(true)
    expect(L.isFollowUp(pick(['fix the auth bug', 'yes but use postgres', 'add tests']))).toBe(false)
  }
})

test('fuzz stuck check: never fires on the first try, fires on the second identical failure', () => {
  for (let k = 0; k < N; k++) {
    const w = L.freshWatch()
    const cmd = str(20) + 'x'
    const err = 'Error: ' + str(30) + 'yyyyyyyyyy'
    expect(L.stuckReason(w, { tool: 'Bash', ok: false, command: cmd, error: err })).toBeUndefined()
    expect(L.stuckReason(w, { tool: 'Bash', ok: false, command: ` ${cmd} `, error: err })).toBe('the same command failed twice')
    expect(L.stuckReason(w, { tool: 'Bash', ok: true, command: cmd })).toBeUndefined()
  }
})

test('fuzz /why: at most six lines, only this chat, never "undefined"', { timeoutMs: 30_000 }, () => {
  for (let k = 0; k < N; k++) {
    const rows: L.TraceRow[] = Array.from({ length: int(0, 30) }, () => ({
      event: pick(['prompt', 'routed', 'shorten', 'other', undefined]), chat: pick(['a', 'b', undefined]), routed: R() < 0.7, text: R() < 0.9 ? str(20) : undefined,
      reason: R() < 0.8 ? str(10) : undefined, route: R() < 0.2 ? null : { family: pick(['opus', 'sonnet', 'haiku', 'x']), effort: pick([...L.EFFORTS]), reason: 'r' },
    }))
    const out = L.whyText(rows, 'a')
    expect(out.split('\n').length <= 6 || !rows.some(r => r.chat === 'a')).toBe(true)
    expect(out.includes('undefined')).toBe(false)
  }
})
