import { expect, test } from 'claude-code/testing'

import * as L from './logic'

test('changelog: bullets of every newer version, newest first, capped', async () => {
  const md = '# Changelog\n\n## 0.21.0 (2026-11-10)\n- A\n- B\n\n## v0.20.0\n* C\n\n## 0.19.0\n- D\n'
  expect(L.changesSince(md, '0.19.0')).toEqual(['0.21.0: A', '0.21.0: B', '0.20.0: C'])
  expect(L.changesSince(md, '0.21.0')).toEqual([])
  expect(L.changesSince(md, '0.0.1', 3)).toEqual(['0.21.0: A', '0.21.0: B', '…and 2 more on GitHub'])
})

test('pinning: the autopilot source gets or loses a release tag, whatever form it was in', async () => {
  const git = '{\n  "x": { "autopilot@autopilot": true },\n  "extraKnownMarketplaces": {\n    "autopilot": {\n      "source": {\n        "source": "git",\n        "url": "https://github.com/ImLiquify/claude-autopilot.git"\n      }\n    }\n  }\n}'
  expect(L.pinnedTag(git)).toBeUndefined()
  const pinned = L.pinSource(git, 'v0.19.0')
  expect(JSON.parse(pinned).extraKnownMarketplaces.autopilot.source).toEqual({ source: 'github', repo: 'ImLiquify/claude-autopilot', ref: 'v0.19.0' })
  expect(JSON.parse(pinned).x).toEqual({ 'autopilot@autopilot': true })
  expect(L.pinnedTag(pinned)).toBe('v0.19.0')
  expect(L.pinnedTag(L.pinSource(pinned))).toBeUndefined()
  expect(L.pinSource('{}', 'v1')).toBe('{}')
})

test('routing table: each tier gets its model and effort', async () => {
  expect(L.routeFor('TRIVIAL')).toMatchObject({ family: 'sonnet', effort: 'low' })
  expect(L.routeFor('NORMAL')).toMatchObject({ family: 'sonnet', effort: 'medium' })
  expect(L.routeFor('HARD')).toMatchObject({ family: 'opus', effort: 'high' })
  expect(L.routeFor('HEAVY')).toMatchObject({ family: 'opus', effort: 'xhigh' })
  expect(L.parseTier('heavy')).toBe('HEAVY')
  expect(L.parseTier('?')).toBeUndefined()
})

test('the check names model and effort: every effort, low to xhigh, on Sonnet and on Opus', async () => {
  for (const f of ['sonnet', 'opus'] as const) for (const e of L.EFFORTS) expect(L.parseRoute(`${f.toUpperCase()} ${e.toUpperCase()}`)).toMatchObject({ family: f, effort: e })
  expect(L.parseRoute('HEAVY')).toMatchObject({ family: 'opus', effort: 'xhigh' })
  expect(L.parseRoute('HARD')).toMatchObject({ family: 'opus', effort: 'high' })
  expect(L.parseRoute('?')).toBeUndefined()
})

test('max is always capped to xhigh; other efforts pass', async () => {
  expect(L.capEffort('max')).toBe('xhigh')
  expect(L.capEffort('low')).toBe('low')
  expect(L.capEffort(undefined)).toBe(undefined)
  expect(L.capEffort('xhigh', 'high')).toBe('high')
  expect(L.capEffort('max', 'medium')).toBe('medium')
  expect(L.capEffort('low', 'high')).toBe('low')
})

test('escalation steps up one rung: effort first, then Sonnet to Opus, never past Opus high', async () => {
  const r = (family: 'sonnet' | 'opus', effort: L.Effort) => ({ ...L.routeFor('NORMAL'), family, effort })
  expect(L.escalate(r('sonnet', 'low'), 'x')).toMatchObject({ family: 'sonnet', effort: 'high' }) // straight to high, no wrong answer in between
  expect(L.escalate(r('opus', 'medium'), 'x')).toMatchObject({ family: 'opus', effort: 'high' })
  expect(L.escalate(r('sonnet', 'high'), 'x')).toMatchObject({ family: 'opus', effort: 'high' })
  expect(L.escalate(r('opus', 'high'), 'x')).toBeNull()
})

test('model lock: above 30k chat tokens; escalation only under the cost cap', async () => {
  expect(L.isLocked(285_000)).toBe(true)
  expect(L.isLocked(10_000)).toBe(false)
  expect(L.canEscalate(undefined)).toBe(true)
  expect(L.canEscalate(40_000)).toBe(true)
  expect(L.canEscalate(285_000)).toBe(false)
})

test('stuck signals: a command failing twice, re-editing the same spot twice', async () => {
  const w = L.freshWatch()
  expect(L.stuckReason(w, { tool: 'Bash', ok: false, command: 'npm test' })).toBeUndefined()
  expect(L.stuckReason(w, { tool: 'Bash', ok: false, command: 'npm test' })).toBe('the same command failed twice')
  const e = (o: string, n: string) => L.stuckReason(w, { tool: 'Edit', ok: true, file: 'a.ts', oldText: o, newText: n })
  e('x', 'const value = computeTheThing(1)')
  e('const value = computeTheThing(1)', 'const value = computeTheThing(2)')
  expect(e('const value = computeTheThing(2)', 'const value = computeTheThing(3)')).toBe('it keeps re-editing the same spot')
})

test('usage: parse the endpoint, roll over at reset, read reset times', async () => {
  const u = L.parseUsage('{"five_hour":{"utilization":76.0,"resets_at":"2026-10-19T04:30:00+00:00"},"seven_day":{"utilization":74,"resets_at":"2026-10-22T06:00:00+00:00"},"seven_day_opus":null}')
  expect(u.five).toEqual({ pct: 76, resetsAt: '2026-10-19T04:30:00+00:00' })
  expect(u.week?.pct).toBe(74)
  const now = Date.parse('2026-10-19T02:00:00Z')
  expect(L.resetsIn(u.five!.resetsAt, now)).toBe('2h 30m')
  expect(L.resetsIn(u.week!.resetsAt, now)).toBe('3d 4h')
  expect(L.current(u.five, now)).toEqual(u.five)
  expect(L.current(u.five, Date.parse('2026-10-19T04:31:00Z'))).toEqual({ pct: 0 })
  expect(L.parseUsage('{"five_hour":null}')).toEqual({ five: undefined, week: undefined })
})


test("the app's hidden notes are split off; the typed request is what remains", async () => {
  const typed = 'Add a dark mode toggle to the settings page'
  const text = `<system-reminder>\nLinked sessions now (status)\n</system-reminder>\n<system-reminder>x</system-reminder>\n${typed}`
  const s = L.splitNotes(text)
  expect(s.body).toBe(typed)
  expect(s.head + s.body).toBe(text)
  expect(L.splitNotes(typed)).toEqual({ head: '', body: typed })
  expect(L.splitNotes('<task-notification>done</task-notification>').body).toBe('<task-notification>done</task-notification>')
})

test('usage readings: a newer window wins, the higher figure wins within one, and old readings show their age', async () => {
  const R = '2026-10-19T04:30:00+00:00', NEXT = '2026-10-19T09:30:00+00:00'
  expect(L.merge({ pct: 6, resetsAt: R, at: 2 }, { pct: 9, resetsAt: R, at: 1 })?.pct).toBe(9)
  expect(L.merge({ pct: 90, resetsAt: R }, { pct: 3, resetsAt: NEXT })?.pct).toBe(3)
  expect(L.merge({ pct: 84 }, { pct: 5, resetsAt: R })?.pct).toBe(5) // an old file without a reset time loses
  expect(L.merge(undefined, { pct: 5 })?.pct).toBe(5)
  // a usage reset: the endpoint's newer, lower reading wins, with or without a reset time
  expect(L.merge({ pct: 60, resetsAt: R, at: 1, api: true }, { pct: 2, resetsAt: R, at: 2, api: true })?.pct).toBe(2)
  expect(L.merge({ pct: 60, resetsAt: R, at: 1, api: true }, { pct: 0, at: 2, api: true })?.pct).toBe(0)
  expect(L.merge({ pct: 0, at: 2, api: true }, { pct: 60, resetsAt: R, at: 1 })?.pct).toBe(0) // an older chat figure can't undo it
  expect(L.merge({ pct: 10, resetsAt: R, at: 1, api: true }, { pct: 12, resetsAt: R, at: 2 })?.pct).toBe(12) // a newer chat figure may raise it
  expect(L.merge({ pct: 10, resetsAt: R, at: 1, api: true }, { pct: 8, resetsAt: R, at: 2 })?.pct).toBe(10) // but never lower it
  expect(L.ago(1_000, 60_000)).toBe('')
  expect(L.ago(0, 120_000)).toBe(' · 2m ago')
  expect(L.ago(0, 7_200_000)).toBe(' · 2h ago')
  expect(L.ago(undefined, 7_200_000)).toBe('')
})

test('mentionsFile spots files the app passes as text', () => {
  expect(L.mentionsFile('[Image: source: C:\a\1.png]')).toBe(true)
  expect(L.mentionsFile('look at @notes.md')).toBe(true)
  expect(L.mentionsFile('open C:/xampp/htdocs/menu.html')).toBe(true)
  expect(L.mentionsFile('Now write a CSV export for the reports screen')).toBe(false)
})

test('Haiku only routes: a stray HAIKU answer runs on Sonnet low, and a route left on Haiku steps up to Sonnet', () => {
  expect(L.parseRoute('HAIKU LOW')).toMatchObject({ family: 'sonnet', effort: 'low' })
  expect(L.escalate({ family: 'haiku', effort: 'low', tier: 'TRIVIAL', reason: 'x' }, 'stuck')).toMatchObject({ family: 'sonnet', effort: 'medium' })
})

test('newer: compares versions by number, never as text', () => {
  expect(L.newer('0.14.0', '0.13.3')).toBe(true)
  expect(L.newer('0.13.10', '0.13.9')).toBe(true)
  expect(L.newer('0.13.3', '0.13.3')).toBe(false)
  expect(L.newer('0.9.0', '0.13.3')).toBe(false)
  expect(L.newer('oops', '0.13.3')).toBe(false)
})

test('auto routing runs exactly the Haiku pick; a switch is priced at the model it goes to', () => {
  expect(L.parseRoute('OPUS MEDIUM')).toMatchObject({ family: 'opus', effort: 'medium' })
  expect(L.parseRoute('SONNET LOW')).toMatchObject({ family: 'sonnet', effort: 'low' })
  expect(L.canEscalate(120_000, 'claude-sonnet-5-5')).toBe(true) // $0.30
  expect(L.canEscalate(120_000, 'claude-opus-5-5')).toBe(false) // $0.60
})

test('follow-ups are carry-on words, not short messages', () => {
  for (const t of ['yes', 'ok do it', 'Go on!', 'yes please', 'thanks', 'sounds good', 'continue']) expect(L.isFollowUp(t)).toBe(true)
  for (const t of ['fix the auth bug', 'add dark mode', 'yes but make it red']) expect(L.isFollowUp(t)).toBe(false)
})

test('file mentions: Windows, macOS and Linux paths and @files; an email is not a file', () => {
  for (const t of ['see C:\\app\\main.ts', 'open /Users/me/app/main.ts', 'look at ~/code/x/main.py', 'check @notes.md', '[Image: source: x.png]']) expect(L.mentionsFile(t)).toBe(true)
  for (const t of ['mail name@mail.com about it', 'make it 1/2 the size', 'add dark mode']) expect(L.mentionsFile(t)).toBe(false)
})

test('home folder is detected on every system', () => {
  expect(L.isHome('C:\\Users\\Kaiser\\', 'C:/Users/Kaiser')).toBe(true)
  expect(L.isHome('/Users/me', '/Users/me')).toBe(true)
  expect(L.isHome('/home/me/project', '/home/me')).toBe(false)
})

test('stuck: the same error twice counts, even from a different command', () => {
  const w = L.freshWatch()
  expect(L.stuckReason(w, { tool: 'Bash', ok: false, command: 'npm test', error: 'FAIL src/date.test.ts\nExpected 29' })).toBeUndefined()
  expect(L.stuckReason(w, { tool: 'Bash', ok: false, command: 'npx jest date', error: 'FAIL src/date.test.ts\nExpected 29' })).toBe('the same error came back twice')
})

test('usage backoff doubles and stops at 10 minutes', () => {
  expect([1, 2, 3, 20].map(L.backoff)).toEqual([10_000, 20_000, 40_000, 600_000])
})

test('settings sizes: only a listed option counts, anything else is the default', () => {
  const long = L.CHOICES.find(c => c.key === 'longAt')!
  expect(L.choiceValue(long, 0)).toBe(0)
  expect(L.choiceValue(long, 150_000)).toBe(150_000)
  expect(L.choiceValue(long, 'junk')).toBe(100_000)
  expect(L.choiceValue(long, undefined)).toBe(100_000)
})

test('overrides start with + (the app runs a message starting with ! as a shell command); ! still parses', () => {
  expect(L.parsePrefix('+extra fix the race in the queue')).toEqual({ text: 'fix the race in the queue', force: '!extra' })
  expect(L.parsePrefix('+Opus hi')).toEqual({ text: 'hi', force: '!opus' })
  expect(L.parsePrefix('!sonnet hi')).toEqual({ text: 'hi', force: '!sonnet' })
  expect(L.parsePrefix('1+1 is 2')).toEqual({ text: '1+1 is 2' })
  expect(L.forced('!extra', L.routeFor('NORMAL'))).toMatchObject({ family: 'opus', effort: 'xhigh', reason: 'you asked: +extra' })
})

test('limit warning: once at 80%, again at 95%, never twice for one window, and fresh in the next window', () => {
  const w = (pct: number, resetsAt = '2026-10-19T04:30:00Z') => ({ pct, resetsAt })
  expect(L.limitWarning(w(79), undefined)).toBeUndefined()
  expect(L.limitWarning({ pct: 90 }, undefined)).toBeUndefined() // no reset time: not a real reading
  const at80 = L.limitWarning(w(82), undefined)!
  expect(at80.level).toBe(80)
  expect(L.limitWarning(w(85, '2026-10-19T04:30:04Z'), at80.key)).toBeUndefined() // the same window, read seconds apart
  const at95 = L.limitWarning(w(96), at80.key)!
  expect(at95.level).toBe(95)
  expect(L.limitWarning(w(97), at95.key)).toBeUndefined()
  expect(L.limitWarning(w(81, '2026-10-19T09:30:00Z'), at95.key)?.level).toBe(80)
})

test('/why lists this chat\'s picks in plain words, and says so when there are none', () => {
  const rows: L.TraceRow[] = [
    { event: 'prompt', chat: 'other', routed: true, text: 'not mine' }, { event: 'routed', chat: 'other', route: null },
    { event: 'prompt', chat: 'abc', routed: true, text: 'fix the  typo' }, { event: 'routed', chat: 'abc', route: { family: 'sonnet', effort: 'medium', reason: 'quick task' } },
    { event: 'shorten', chat: 'abc', reason: '🗜️ Shortening this chat: new task' },
    { event: 'prompt', chat: 'abc', routed: true, text: 'plan it' }, { event: 'routed', chat: 'abc', route: null },
  ]
  expect(L.whyText(rows, 'abc')).toBe('"fix the typo" → Sonnet Medium (quick task)\nShortened the chat: Shortening this chat: new task\n"plan it" → your own model and effort')
  expect(L.whyText(rows, 'zzz')).toContain('No model picks')
})

test('a chat cools after an hour, and only a known last turn counts', () => {
  expect(L.isCold(0, L.COLD_AFTER_MS + 1)).toBe(true)
  expect(L.isCold(0, L.COLD_AFTER_MS / 2)).toBe(false)
  expect(L.isCold(undefined, L.COLD_AFTER_MS * 5)).toBe(false)
})

test('Keep going holds for 50k more of chat, and ends early if the chat shrank', async () => {
  expect(L.keepGoingHolds(160_000, undefined)).toBe(false)
  expect(L.keepGoingHolds(160_000, 150_000)).toBe(true)
  expect(L.keepGoingHolds(200_000, 150_000)).toBe(false)
  expect(L.keepGoingHolds(60_000, 150_000)).toBe(false)
})

test('hand-off: the check word, when a helper is worth it, the cost comparison and the pause', async () => {
  expect(L.parseHand('OPUS HIGH WORKER')).toBe('worker')
  expect(L.parseHand('opus medium expert SAME')).toBe('expert')
  expect(L.parseHand('OPUS MEDIUM SOLO')).toBe(undefined)
  expect(L.parseHand('OPUS MEDIUM')).toBe(undefined)
  // A cheaper helper is worth it from an Opus chat of any size; a same-model helper only when the chat is big.
  expect(L.worthHanding('worker', 0, 'opus')).toBe(true)
  expect(L.worthHanding('worker', 0, 'sonnet')).toBe(false)
  expect(L.worthHanding('expert', 10_000, 'opus')).toBe(false)
  expect(L.worthHanding('expert', 40_000, 'opus')).toBe(true)
  const u = { input_tokens: 0, output_tokens: 10_000, cache_read_input_tokens: 500_000, cache_creation_input_tokens: 50_000 }
  const near = (a: number, b: number) => expect(Math.abs(a - b) < 0.01).toBe(true)
  // Sonnet helper, 25 steps, 150k Opus chat: 0.35 for the helper plus 0.09 of the chat's own work, against 1.37 in the chat.
  const w = L.handResult(u, 'sonnet', 'opus', 25, 150_000)
  near(w.cost, 0.44)
  expect(w.saved).toBeGreaterThan(0.85)
  // Opus helper: same prices, the saving is the re-reading alone, less the helper's start-up.
  const x = L.handResult(u, 'opus', 'opus', 25, 150_000)
  near(x.saved, 0.75 - 0.08 - 0.09)
  // One step: the start-up is not paid back.
  expect(L.handResult({ ...u, cache_read_input_tokens: 0, output_tokens: 300 }, 'opus', 'opus', 1, 60_000).saved).toBeLessThan(0)
  let t: L.HandTally | undefined
  for (const s of [1, -0.2, -0.2, -0.2, -0.2]) t = L.tallyHand(t, s)
  expect(t!.paused).toBe(false) // the last five together still saved
  t = L.tallyHand(t, -0.3)
  expect(t!.paused).toBe(true)
  expect(t!.n).toBe(6)
})

test('swarm: the check word, who leads it, the note, the words in the bar and the count', async () => {
  expect(L.parseHand('OPUS HIGH SWARM')).toBe('swarm')
  expect(L.parseHand('sonnet medium swarm NEW')).toBe('swarm')
  const r = (family: L.Family, effort: L.Effort): L.Route => ({ family, effort, reason: 'x' })
  // Opus at least, high effort at least: the split and the briefs decide the result. Never moved down.
  expect(L.swarmLead(r('sonnet', 'low'))).toMatchObject({ family: 'opus', effort: 'high' })
  expect(L.swarmLead(r('opus', 'xhigh'))).toMatchObject({ family: 'opus', effort: 'xhigh' })
  expect(L.swarmLead(r('fable', 'medium'))).toMatchObject({ family: 'fable', effort: 'high' })
  const note = L.swarmNote(3)
  for (const s of [L.SWARM_MARK, 'Split it into 2 to 3 parts', 'autopilot:worker once per part, all in one message', 'no two parts change the same file', 'check the whole yourself', 'Do it yourself instead']) expect(note).toContain(s)
  expect(L.swarmText({ n: 4, left: 3 })).toBe('swarm: 3 of 4 helpers working')
  expect(L.swarmText({ n: 1, left: 1 })).toBe('swarm: 1 of 1 helper working')
  expect(L.swarmResult(3, 60, 1, 2)).toBe('3 helpers did 60 steps for about 50% less than doing them in this chat.')
  expect(L.swarmResult(1, 2, 3, 2)).toBe('1 helper did 2 steps for about 50% more than doing them in this chat.')
  expect(L.swarmResult(0, 0, 0, 0)).toContain('about 0% less')
})

test('swarm: a job Sonnet would have done is measured at Sonnet prices, with the Opus lead counted as extra', async () => {
  const u = { input_tokens: 0, output_tokens: 10_000, cache_read_input_tokens: 500_000, cache_creation_input_tokens: 50_000 }
  const opusJob = L.handResult(u, 'sonnet', 'opus', 25, 50_000), sonnetJob = L.handResult(u, 'sonnet', 'sonnet', 25, 50_000, 'opus')
  expect(sonnetJob.cost).toBe(opusJob.cost) // the same helper, briefed and checked by the same Opus chat
  expect(sonnetJob.solo).toBeLessThan(opusJob.solo * 0.6)
  expect(L.handResult(u, 'sonnet', 'sonnet', 25, 50_000).cost).toBeLessThan(sonnetJob.cost)
})

test('/why shows what a swarm took', async () => {
  const text = L.whyText([{ chat: 'a', event: 'swarm', helpers: 4, steps: 80, cost: 1, solo: 1.5 }, { chat: 'b', event: 'swarm', helpers: 9, steps: 1, cost: 1, solo: 1 }], 'a')
  expect(text).toBe('Swarm: 4 helpers did 80 steps for about 33% less than doing them in this chat.')
})

test('long counts the chat above a bare start only', async () => {
  expect(L.longSize(130_000, 80_000)).toBe(50_000)
  expect(L.longSize(130_000, 20_000)).toBe(110_000)
  expect(L.longSize(10_000, 80_000)).toBe(0)
})

test('idle stages: look around 30 s, play a minute, rest, play again, asleep at 15 minutes', async () => {
  expect(L.idleStage(0)).toBe('idle')
  expect(L.idleStage(30_000)).toBe(0)
  expect(L.idleStage(90_000)).toBe('idle')
  expect(L.idleStage(135_000)).toBe(1)
  expect(L.idleStage(15 * 60_000)).toBe('sleep')
})

test('the next activity is random but never the one just played', async () => {
  for (const r of [0, 0.3, 0.6, 0.999]) expect(L.pickAct('guitar', r)).not.toBe('guitar')
  expect(new Set([0, 0.3, 0.6, 0.999].map(r => L.pickAct(undefined, r))).size).toBe(4)
})

test('cost per step: list prices, with each model\'s own price for re-read text', () => {
  const near = (a: number, b: number) => expect(Math.abs(a - b) < 1e-9).toBe(true)
  const u = { input_tokens: 1000, output_tokens: 1000, cache_read_input_tokens: 100_000, cache_creation_input_tokens: 10_000 }
  near(L.costOf(u, 'opus'), 0.004 + 0.02 + 0.02 + 0.08)
  near(L.costOf(u, 'fable'), 0.008 + 0.04 + 0.02 + 0.16)
  near(L.costOf({ ...u, ephemeral_5m_input_tokens: 10_000 }, 'opus'), 0.004 + 0.02 + 0.02 + 0.05)
  near(L.costOf({ ...u, cache_read_input_tokens: 10_000 }, 'haiku'), 0.0001 + 0.0005 + 0.0001 + 0.002)
  near(L.costOf(u, 'haiku'), 5 * (0.0001 + 0.0005 + 0.001 + 0.002)) // a prompt over 100k costs five times as much
})

test('before and now: like against like, a change only with enough messages, and the usual mix', async () => {
  const since = new Date(2026, 11, 22, 12).getTime(), T = (n: number, usd: number, sec: number) => ({ n, usd: n * usd, sec: n * sec }), none = T(0, 0, 0)
  expect(L.compareNote(undefined)).toBe('Reading your chats…')
  const before = [T(10, 0.3, 30), T(10, 1, 180), T(5, 3.4, 840)]
  const start = { since, before, now: [none, none, none] }
  expect(L.compareRows(start)).toEqual([
    { label: 'Quick (up to 5 steps)', before: '$0.30 · 30s', now: '–', change: '–' },
    { label: 'Medium (6 to 24)', before: '$1.00 · 3 min', now: '–', change: '–' },
    { label: 'Big (25 or more)', before: '$3.40 · 14 min', now: '–', change: '–' },
  ])
  expect(L.compareNote(start)).toContain('Before: the 30 days up to 22 Dec. Now: fills in as you work with Autopilot on.')
  const some = { since, before, now: [T(6, 0.24, 33), T(2, 0.5, 90), none] }
  expect(L.compareRows(some).map(r => r.change)).toEqual(['−20% · +10%', '2 of 5 messages', '–'])
  expect(L.compareNote(some)).toContain('since then, with Autopilot on')
  // Mostly quick messages now: the mix row still weighs each size as before, so 3 + 10 + 17 becomes 2.4 + 10 + 10.2.
  const full = L.compareRows({ since, before, now: [T(500, 0.24, 30), T(5, 1, 180), T(5, 2.04, 504)] })
  expect(full[3]).toEqual({ label: 'Your usual mix', before: '$1.20 · 4 min', now: '$0.90 · 3 min', change: '−25% · −27%' })
  expect(full[1]!.change).toBe('same · same')
})

test("the app's usage card: its figures, a limit it leaves out, and answers that say nothing", async () => {
  const card = (windows: unknown, status = 'ok') => JSON.stringify({ plan: { status, plan: 'Pro', windows } })
  const R5 = '2026-12-22T09:00:00.000Z', R7 = '2026-12-24T06:00:00.000Z'
  expect(L.parseAppUsage(card([{ label: '5-hour limit', percentUsed: 47, resetsAt: R5 }, { label: 'Weekly · Opus', percentUsed: 12, resetsAt: R7 }, { label: 'Weekly · all models', percentUsed: 61, resetsAt: R7 }])))
    .toEqual({ five: { pct: 47, resetsAt: R5 }, week: { pct: 61, resetsAt: R7 } })
  expect(L.parseAppUsage(card([{ label: 'Weekly · all models', percentUsed: 61, resetsAt: null }]))).toEqual({ five: { pct: 0 }, week: { pct: 61, resetsAt: undefined } })
  for (const bad of ['', 'nope', 'null', '{}', card([], 'unavailable'), card([]), card('x'), card([{ label: '5-hour limit', percentUsed: null }, null])]) expect(L.parseAppUsage(bad)).toBeUndefined()
})

test("usage: the app's figure stands against a chat's own, and a reading of unknown age only fills an empty bar", async () => {
  const app = { pct: 0, at: 1_000, api: true, app: true }, own = { pct: 47, resetsAt: '2026-12-22T09:00:00Z', at: 60_000 }
  expect(L.merge(app, own)).toBe(app)
  expect(L.merge(own, app)).toBe(app)
  expect(L.merge(app, { ...own, at: 1_000 + L.APP_HOLDS })?.pct).toBe(47) // the app went quiet: the chat's own newer figure counts again
  expect(L.merge(app, { pct: 3, at: 2_000, api: true })?.pct).toBe(3)
  const old = { pct: 80, resetsAt: '2026-12-22T09:00:00Z' }
  expect(L.merge({ ...own, pct: 5 }, old)?.pct).toBe(5)
  expect(L.merge(old, { ...own, pct: 5 })?.pct).toBe(5)
  expect(L.merge(undefined, old)).toBe(old)
})

test('model names carry the version, from any form of the id', () => {
  for (const [id, name] of [['claude-opus-5-6', 'Opus 5.6'], ['claude-opus-5-6[1m]', 'Opus 5.6'], ['claude-fable-5-2', 'Fable 5.2'], ['claude-haiku-4-5-20251001', 'Haiku 4.5'], ['claude-opus-4-20250514', 'Opus 4'],
    ['claude-3-5-sonnet-20241022', 'Sonnet 3.5'], ['global.anthropic.claude-opus-5-6', 'Opus 5.6'], ['anthropic.claude-sonnet-4-5-20250929-v1:0', 'Sonnet 4.5'], ['claude-sonnet-10-12', 'Sonnet 10.12'], ['opus', 'Opus'], ['gpt-x', 'gpt-x']] as const) expect(L.modelName(id)).toBe(name)
  expect(L.modelName(undefined)).toBe('?')
  expect(['low', 'medium', 'high', 'xhigh', 'max', undefined].map(L.effortName)).toEqual(['Low', 'Medium', 'High', 'Extra', 'Max', ''])
})

test('the lock words: alone or in front of a message, any capitals; look-alikes are normal messages', () => {
  expect(L.parseLock('?Fable')).toEqual({ do: 'lock', family: 'fable', text: '' })
  expect(L.parseLock('  ?OPUS plan my launch ')).toEqual({ do: 'lock', family: 'opus', text: 'plan my launch' })
  expect(L.parseLock('?model sonnet')).toEqual({ do: 'lock', family: 'sonnet', text: '' })
  expect(L.parseLock('?model')).toEqual({ do: 'help', text: '' })
  expect(L.parseLock('?on')).toEqual({ do: 'unlock', text: '' })
  expect(L.parseLock('?on fix the bug', true)).toEqual({ do: 'unlock', text: 'fix the bug' })
  for (const s of ['?what is this', '?opuses', '?on the way home', '? fable', 'is it ?fable', '?', '??fable', '?once more', '?model of the car', '?fable?']) expect(L.parseLock(s)).toBeUndefined()
})

test('stuck while the person locked a model: only the effort rises, on any model', () => {
  const r = (family: L.Family, effort: L.Effort): L.Route => ({ family, effort, tier: 'NORMAL', reason: 'x' })
  for (const f of ['haiku', 'sonnet', 'opus', 'fable'] as const) {
    expect(L.escalate(r(f, 'low'), 'stuck', true)).toMatchObject({ family: f, effort: 'high' })
    expect(L.escalate(r(f, 'high'), 'stuck', true)).toBeNull()
  }
})

test('start texts wrapped in hook JSON are cut too; other JSON context stays', () => {
  const sp = '<EXTREMELY_IMPORTANT>\nYou have superpowers.\n\nlong text\n</EXTREMELY_IMPORTANT>'
  const only = JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: sp } }, null, 2)
  expect(L.cutStartTexts(only)).toBe('')
  const mixed = JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: `${sp}\nKeep this line.` } })
  expect(JSON.parse(L.cutStartTexts(mixed)).hookSpecificOutput).toEqual({ hookEventName: 'SessionStart', additionalContext: 'Keep this line.' })
  const other = JSON.stringify({ hookSpecificOutput: { additionalContext: 'graph map is here' } })
  expect(L.cutStartTexts(other)).toBe(other)
  expect(L.cutStartTexts('{ not json')).toBe('{ not json')
})

test('trimOutput: exact repeats and progress redraws collapse; unique lines, errors and short output stay', () => {
  const filler = Array.from({ length: 60 }, (_, i) => `compiled module ${i}`)
  const log = ['start', ...Array(300).fill('waiting for server...'), ...filler, 'ERROR: port in use', 'ERROR: port in use', 'ERROR: port in use', '10%\r50%\r100%', 'done'].join('\n')
  const r = L.trimOutput(log)
  expect(r.cut).toBe(299)
  expect(r.text).toContain('waiting for server...\n… (the line above repeated 299 more times)')
  for (const l of filler) expect(r.text).toContain(l) // every unique line kept
  expect(r.text.split('ERROR: port in use').length - 1).toBe(3) // errors never collapsed
  expect(r.text).toContain('\n100%\n') // a progress bar keeps its last state
  expect(r.text).not.toContain('50%')
  expect(L.trimOutput('a\na\na\na')).toEqual({ text: 'a\na\na\na', cut: 0 }) // short output untouched
  const blank = ['x'.repeat(2100), '', '', '', '', 'end'].join('\n')
  expect(L.trimOutput(blank).text).toBe(['x'.repeat(2100), '', 'end'].join('\n')) // blank runs shrink to one, with no note
})

test('trimOutput on Windows and colored output: CRLF lines keep their text, color codes go, two repeats stay', () => {
  const crlf = [...Array(200).fill('Downloading...'), 'Build succeeded.'].join('\r\n')
  const r = L.trimOutput(crlf)
  expect(r.text).toBe('Downloading...\n… (the line above repeated 199 more times)\nBuild succeeded.')
  const color = Array(150).fill('\x1b[32mok\x1b[0m test passed').join('\n')
  expect(L.trimOutput(color).text).toBe('ok test passed\n… (the line above repeated 149 more times)')
  const twice = ['y'.repeat(2100), 'same', 'same', 'end'].join('\n')
  expect(L.trimOutput(twice).text).toBe(twice) // only runs of three or more collapse
  const tiny = ['y'.repeat(2100), 'a', 'a', 'a', 'end'].join('\n')
  expect(L.trimOutput(tiny)).toEqual({ text: tiny, cut: 0 }) // a note longer than the lines it replaces is never written
  expect(L.trimOutput('')).toEqual({ text: '', cut: 0 })
  const warn = Array(100).fill('npm WARN deprecated left-pad@1.0.0').join('\n')
  expect(L.trimOutput(warn).text).toBe(warn) // warnings are never collapsed
})

test('the newer of the menu and the short name wins; a bigger chat size, a pinned id and an unknown version are left alone', () => {
  const at = (session: string | undefined, newest?: string, want = 'opus') => L.modelFor(want, session, newest)
  expect(at('claude-opus-5-6', 'claude-opus-5-7')).toBe('opus')
  expect(at('claude-opus-5-9', 'claude-opus-5-10')).toBe('opus')
  expect(at('claude-opus-5-6', 'claude-opus-6')).toBe('opus')
  expect(at('claude-opus-4-1-20250805', 'claude-opus-5-6')).toBe('opus')
  for (const n of ['claude-opus-5-6', 'claude-opus-5-5', 'claude-sonnet-9-9', 'opus', '', undefined]) expect(at('claude-opus-5-6', n)).toBe('claude-opus-5-6')
  expect(at('claude-opus-5-6[1m]', 'claude-opus-5-7')).toBe('claude-opus-5-6[1m]')
  expect(at('opus', 'claude-opus-5-7')).toBe('opus')
  expect(at('claude-opus-5-6', 'claude-opus-5-7', 'claude-opus-5-5')).toBe('claude-opus-5-5')
  expect(at('claude-sonnet-5-6', 'claude-opus-5-7')).toBe('opus')
})
