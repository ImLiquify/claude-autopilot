import { expect, test } from 'claude-code/testing'

import { bannerSvg, bellPic, chipOf, lockHint, meterOf, MINI_CRAB_H, MINI_EXPAND, MINI_GAP, MINI_H, miniCrab, miniMeter, miniRow, miniTitle, miniTokens, PENCIL_BLUE, pencilPic, routeLine, tokenText, usageText } from './banner'

test('the minimized row: every piece is the same height, with its size told and its text on one line', async () => {
  expect(miniCrab('work').source).toContain('class="tap"')
  const meter = miniMeter({ label: '5-hour', pct: 91, sub: 'resets in 12m' })
  for (const s of ['5-hour', '91%', '#e5484d']) expect(meter.source).toContain(s)
  expect(miniMeter({ label: 'Week', sub: 'loading…' }).source).toContain('…')
  const bare = miniMeter({ label: '5-hour', pct: 91, sub: '' }, false)
  expect(bare.source).toContain('91%')
  expect(bare.source).not.toContain('<rect')
  const life = miniTokens('Lifetime 10.6B tokens')
  for (const s of ['>Lifetime<', '>10.6B tokens<']) expect(life.source).toContain(s)
  for (const p of [meter, bare, life, MINI_EXPAND, miniTitle('Opus 5.6 Medium'), miniTitle('Fable 5.2', true)]) {
    expect(p.height).toBe(MINI_H)
    expect(p.source).toContain(`width="${p.width}" height="${MINI_H}"`)
    for (const [, y] of p.source.matchAll(/<text[^>]* y="([^"]+)"/g)) expect(y).toBe('16')
  }
})

test('the minimized crab: the room above its head is outside its own height, so it is centred on the text', () => {
  const crab = miniCrab('idle')
  expect(Math.round(MINI_CRAB_H * 10) / 10).toBe(25.6) // 8 blocks of 3.2
  expect(crab.height).toBe(38.4)
})

test('the minimized row gives things up as it narrows, and always fits', () => {
  const chip = { title: 'Opus 5.6 Medium', sub: '', locked: false }, five = { label: '5-hour', pct: 100, sub: '' }, week = { label: 'Week', pct: 100, sub: '' }
  const at = (columns: number) => miniRow(chip, five, week, 'Lifetime 16.8B tokens', columns)
  const shown = (columns: number) => [at(columns).title ? 'title' : '', ...at(columns).parts.map(p => p.key)].filter(Boolean).join(' ')
  expect(shown(120)).toBe('title five week life')
  expect(at(120).parts[2]!.pic.source).toContain('16.8B tokens')
  expect(at(89).parts[2]!.pic.source).toContain('>16.8B<')
  // The width and figures of the report that started this: all of it still fits, on one line.
  expect(miniRow({ ...chip, title: 'Opus 5.6' }, { ...five, pct: 2 }, { ...week, pct: 1 }, 'Lifetime 16.8B tokens', 84).parts.length).toBe(3)
  expect(shown(70)).toBe('title five week')
  expect(shown(55)).toBe('title five week')
  expect(at(55).parts[0]!.pic.source).not.toContain('<rect') // no little bars any more
  expect(shown(45)).toBe('title five')
  expect(shown(30)).toBe('five')
  let last = 99
  for (let columns = 130; columns >= 28; columns--) {
    const { title, parts } = at(columns), n = parts.length + (title ? 1 : 0)
    const px = 73.6 + 22 + (title?.width ?? 0) + parts.reduce((sum, p) => sum + p.pic.width, 0) + parts.length - 1 + (n + parts.length) * MINI_GAP * 7.5
    expect(px <= columns * 7.5).toBe(true)
    expect(n <= last).toBe(true)
    last = n
  }
})

test('eyes blink with a hidden lid, and every block sits on whole units', async () => {
  const svg = miniCrab('think').source
  expect(svg).toContain('<rect opacity="0" class="lid"')
  expect(svg).not.toContain('scaleY')
  // Whole blocks only, or at 125% scaling the eyes and legs round unevenly: that was the broken eye.
  for (const pose of ['idle', 'think', 'work', 'sleep', 'guitar', 'games', 'rope', 'juggle'] as const) {
    for (const [r] of miniCrab(pose).source.matchAll(/<rect[^>]*>/g)) {
      for (const [, n] of r.matchAll(/ (?:x|y|width|height)="([^"]+)"/g)) expect(Number.isInteger(Number(n))).toBe(true)
    }
  }
})

test('one drawing, only scaled: the full card and the minimized strip draw the same mascot', async () => {
  for (const pose of ['idle', 'think', 'work', 'sleep', 'guitar', 'games', 'rope', 'juggle'] as const) {
    const full = bannerSvg({ title: 'm', sub: 'x', locked: false }, { label: 'S', sub: '' }, { label: 'W', sub: '' }, 't', pose)[0]
    const mini = miniCrab(pose).source
    const art = (s: string) => s.slice(s.indexOf('shape-rendering'), s.includes('</g>\n<text') ? s.indexOf('</g>\n<text') + 4 : s.lastIndexOf('</svg>'))
    expect(full).toContain('scale(4)')
    expect(mini).toContain('scale(3.2)')
    expect(art(full)).toBe(art(mini))
  }
})

test('idle: the eyes look left and right, then blink; asleep: eyes shut and three Zs', async () => {
  const idle = miniCrab('idle').source
  for (const s of ['class="look"', 'class="lt"', 'class="lb"']) expect(idle).toContain(s)
  expect(idle).not.toContain('class="t2 z')
  const sleep = miniCrab('sleep').source
  for (const s of ['x="9" y="2" width="2" height="1" fill="#1f1e1b"', 'class="t2 z z1"', 'class="t2 z z3"', '>Z</text>']) expect(sleep).toContain(s)
  expect(sleep).not.toContain('height="2" fill="#1f1e1b"') // no open eyes
})

test('the desktop card is two pieces, so a narrow column stacks them', async () => {
  const [chip, usage] = bannerSvg({ title: 'Opus · low', sub: 'x', locked: false }, { label: 'S', pct: 1, sub: '' }, { label: 'W', pct: 5, sub: '' }, 't')
  expect(chip).toContain('width="361"') // one width, so a narrow column stacks them evenly
  expect(usage).toContain('width="361"')
})

test('the desktop card draws the model, both rings with resets, the lock and dark mode', async () => {
  const svg = bannerSvg({ title: 'Opus · low', sub: 'locked: a switch re-reads 330k', locked: true }, { label: 'Session', pct: 91, sub: 'resets in 12m' }, { label: 'Week', sub: 'loading…' }, 'Lifetime 1k tokens').join('')
  expect(svg.startsWith('<svg')).toBe(true)
  for (const s of ['Opus · low', 'locked: a switch re-reads 330k', '91%', 'Session', 'resets in 12m', 'Week', 'loading…', '#e5484d', 'prefers-color-scheme: dark']) expect(svg).toContain(s)
  expect(bannerSvg({ title: '<b>', sub: 'x', locked: false }, { label: 'S', pct: 0, sub: 'reset' }, { label: 'W', pct: 5, sub: '' }, 't')[0]).toContain('&lt;b&gt;')
})

test('activities are flip-books: one frame at a time, frame 0 alone when motion is reduced', async () => {
  for (const [pose, name, n] of [['guitar', 'gtr', 2], ['games', 'pad', 4], ['rope', 'rope', 4], ['juggle', 'jug', 12]] as const) {
    const svg = miniCrab(pose).source
    expect(svg).toContain(`<g class="${name}0">`)
    expect(svg).toContain(`<g class="${name}${n - 1}" opacity="0">`)
    expect(svg).not.toContain(`class="${name}${n}"`)
    expect(svg).toContain(`@keyframes ${name}{`)
  }
})

test('the eyes stay a block inside the body, even looking aside', async () => {
  for (const pose of ['idle', 'think', 'work', 'guitar', 'games', 'rope', 'juggle'] as const) {
    for (const [, x] of miniCrab(pose).source.matchAll(/<rect x="(\d+)" y="\d+" width="1" height="2" fill="#1f1e1b"/g)) {
      expect(Number(x)).toBeGreaterThanOrEqual(pose === 'idle' ? 10 : 9) // idle eyes slide a block either way
      expect(Number(x)).toBeLessThanOrEqual(pose === 'idle' ? 13 : 14)
    }
  }
})

test('the bar names the version and the effort: the one that answered, else the last known one, else the bare name', () => {
  const route = (family: string, effort: string) => ({ family, effort, tier: 'HARD', reason: 'hard task' }) as never
  const v = { mode: 'auto', now: 0, route: route('opus', 'medium') } as const
  expect(chipOf({ ...v, used: { model: 'claude-opus-5-6', effort: 'medium' } })).toEqual({ title: 'Opus 5.6 Medium', sub: 'hard task', locked: false })
  expect(chipOf({ ...v, used: { model: 'opus', id: 'claude-opus-5-6' } }).title).toBe('Opus 5.6 Medium')
  expect(chipOf({ ...v, used: { model: 'claude-sonnet-5-5' }, ids: { opus: 'claude-opus-5-6' } }).title).toBe('Opus 5.6 Medium') // about to move: the last Opus that answered
  expect(chipOf({ ...v }).title).toBe('Opus Medium') // the very first message ever
  expect(chipOf({ ...v, route: route('sonnet', 'xhigh'), used: { model: 'sonnet' }, ids: { sonnet: 'claude-sonnet-5-6' } }).title).toBe('Sonnet 5.6 Extra')
  expect(chipOf({ ...v, used: { model: 'opus', id: 'claude-sonnet-5-6' } }).title).toBe('Sonnet 5.6 Medium') // Claude Code answered with another model: say so
  const svg = bannerSvg(chipOf({ ...v, route: route('sonnet', 'xhigh'), used: { model: 'claude-sonnet-5-6' } }), { label: 'S', sub: '' }, { label: 'W', sub: '' }, 't')[0]
  expect(svg).toContain('>Sonnet 5.6 Extra<')
  expect(svg).not.toContain('Extra effort')
})

test("Autopilot staying on a model is not drawn as the person's lock; a locked model has the lock, the hint and the way back", () => {
  const used = { model: 'claude-opus-5-6', effort: 'high' }
  const own = { mode: 'auto', now: 0, route: null, used, lock: 90_000 } as const
  expect(chipOf(own)).toEqual({ title: 'Opus 5.6 High', sub: 'staying: a switch re-reads 90k', locked: false })
  expect(routeLine(own)).not.toContain('lock')
  expect(lockHint(own)).toBe('Lock a model in this chat: ?fable ?opus ?sonnet ?haiku')
  expect(lockHint(own, true)).toContain('/lock fable')
  const pinned = { ...own, pin: 'fable', ids: { fable: 'claude-fable-5-2' } } as const
  expect(chipOf(pinned)).toEqual({ title: 'Fable 5.2 High', sub: 'locked in this chat', locked: true })
  expect(lockHint(pinned)).toBe('🔒 Fable 5.2 High, locked in this chat. Type ?on for Autopilot')
  expect(lockHint(pinned, true)).toContain('/lock off')
  expect(lockHint({ ...pinned, ctx: 120_000 })).toContain('read this whole chat once (about 120k tokens)')
  expect(lockHint({ ...pinned, ctx: 120_000, used: { model: 'fable' } })).not.toContain('whole chat')
  expect(miniTitle('Fable 5.2 High', true).source).toContain('stroke="#d97757"')
  expect(miniTitle('Fable 5.2 High').source).not.toContain('stroke="#d97757"')
})

test('the line about tokens is never cut off, not even with a huge lifetime count in a long chat', () => {
  const m = { label: 'Week', pct: 1, sub: '' }
  expect(bannerSvg({ title: 'T', sub: '', locked: false }, m, m, tokenText(16_636_952_947, 248_000))[1]).toContain('Lifetime 16.6B tokens<')
})

test('the bell: its number is red while the notices show and grey while they are put away, and there is none without any', () => {
  const red = (n: number, hid: boolean) => [bellPic(n, hid).source.includes('fill="#d2553a"'), bellPic(n, hid).source.includes(`>${n > 9 ? '9+' : n}<`)]
  expect([red(3, false), red(3, true), red(12, true)]).toEqual([[true, true], [false, true], [false, true]])
  expect(bellPic(3, true).source).toContain('fill="#7d7a73"')
  expect(bellPic(0).source).not.toContain('<text')
})

test('the pencil: its number is blue, never the red of a chat that waits, and a disc stands behind it while its list is open', () => {
  const { source } = pencilPic(2)
  expect([source.includes(`fill="${PENCIL_BLUE}"`), source.includes('>2<'), source.includes('#d2553a'), source.includes('class="lit"'), pencilPic(2, true).source.includes('class="lit"')]).toEqual([true, true, false, false, true])
})
