import { expect, test } from 'claude-code/testing'

import { bannerSvg, chipOf, lockHint, meterOf, miniCrab, miniMeter, miniTokens, routeLine, tokenText, usageText } from './banner'

test('the minimized row: crab with the model, meters, lifetime tokens, each 24px tall', async () => {
  const crab = miniCrab('Opus · low', 'work')
  for (const s of ['Opus · low', 'class="tap"']) expect(crab).toContain(s)
  expect(crab).not.toContain('slot') // no background behind the crab
  const meter = miniMeter({ label: '5-hour', pct: 91, sub: 'resets in 12m' })
  for (const s of ['5-hour', '91%', '#e5484d', 'height="24"']) expect(meter).toContain(s)
  expect(miniMeter({ label: 'Week', sub: 'loading…' })).toContain('…')
  const life = miniTokens('Lifetime 10.6B tokens')
  for (const s of ['>Lifetime<', '>10.6B tokens<']) expect(life).toContain(s)
})

test('eyes blink with a hidden lid, and every block sits on whole units', async () => {
  const svg = miniCrab('x', 'think')
  expect(svg).toContain('<rect opacity="0" class="lid"')
  expect(svg).not.toContain('scaleY')
  // Whole blocks only, or at 125% scaling the eyes and legs round unevenly: that was the broken eye.
  for (const pose of ['idle', 'think', 'work', 'sleep', 'guitar', 'games', 'rope', 'juggle'] as const) {
    for (const [r] of miniCrab('x', pose).matchAll(/<rect[^>]*>/g)) {
      for (const [, n] of r.matchAll(/ (?:x|y|width|height)="([^"]+)"/g)) expect(Number.isInteger(Number(n))).toBe(true)
    }
  }
})

test('one drawing, only scaled: the full card and the minimized strip draw the same mascot', async () => {
  for (const pose of ['idle', 'think', 'work', 'sleep', 'guitar', 'games', 'rope', 'juggle'] as const) {
    const full = bannerSvg({ title: 'm', sub: 'x', locked: false }, { label: 'S', sub: '' }, { label: 'W', sub: '' }, 't', pose)[0]
    const mini = miniCrab('m', pose)
    const art = (s: string) => s.slice(s.indexOf('shape-rendering'), s.indexOf('</g>\n<text') + 4)
    expect(full).toContain('scale(4)')
    expect(mini).toContain('scale(3.2)')
    expect(art(full)).toBe(art(mini))
  }
})

test('idle: the eyes look left and right, then blink; asleep: eyes shut and three Zs', async () => {
  const idle = miniCrab('m', 'idle')
  for (const s of ['class="look"', 'class="lt"', 'class="lb"']) expect(idle).toContain(s)
  expect(idle).not.toContain('class="t2 z')
  const sleep = miniCrab('m', 'sleep')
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
    const svg = miniCrab('m', pose)
    expect(svg).toContain(`<g class="${name}0">`)
    expect(svg).toContain(`<g class="${name}${n - 1}" opacity="0">`)
    expect(svg).not.toContain(`class="${name}${n}"`)
    expect(svg).toContain(`@keyframes ${name}{`)
  }
})

test('the eyes stay a block inside the body, even looking aside', async () => {
  for (const pose of ['idle', 'think', 'work', 'guitar', 'games', 'rope', 'juggle'] as const) {
    for (const [, x] of miniCrab('m', pose).matchAll(/<rect x="(\d+)" y="\d+" width="1" height="2" fill="#1f1e1b"/g)) {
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
  expect(miniCrab('Fable 5.2 High', 'idle', true)).toContain('stroke="#d97757"')
  expect(miniCrab('Fable 5.2 High', 'idle')).not.toContain('stroke="#d97757"')
})

test('the line about tokens is never cut off, not even with a huge lifetime count in a long chat', () => {
  const m = { label: 'Week', pct: 1, sub: '' }
  expect(bannerSvg({ title: 'T', sub: '', locked: false }, m, m, tokenText(16_636_952_947, 248_000))[1]).toContain('Lifetime 16.6B tokens<')
})
