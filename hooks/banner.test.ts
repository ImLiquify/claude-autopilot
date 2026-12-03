import { expect, test } from 'claude-code/testing'

import { bannerSvg, chipOf, meterOf, miniCrab, miniMeter, miniTokens, routeLine, usageText } from './banner'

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
    const full = bannerSvg({ title: 'm', sub: 'x', locked: false, extra: false }, { label: 'S', sub: '' }, { label: 'W', sub: '' }, 't', pose)[0]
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
  const [chip, usage] = bannerSvg({ title: 'Opus · low', sub: 'x', locked: false, extra: false }, { label: 'S', pct: 1, sub: '' }, { label: 'W', pct: 5, sub: '' }, 't')
  expect(chip).toContain('width="318"')
  expect(usage).toContain('width="412"')
})

test('the desktop card draws the model, both rings with resets, the lock and dark mode', async () => {
  const svg = bannerSvg({ title: 'Opus · low', sub: 'locked: a switch re-reads 330k', locked: true, extra: false }, { label: 'Session', pct: 91, sub: 'resets in 12m' }, { label: 'Week', sub: 'loading…' }, 'Lifetime 1k tokens').join('')
  expect(svg.startsWith('<svg')).toBe(true)
  for (const s of ['Opus · low', 'locked: a switch re-reads 330k', '91%', 'Session', 'resets in 12m', 'Week', 'loading…', '#e5484d', 'prefers-color-scheme: dark']) expect(svg).toContain(s)
  expect(bannerSvg({ title: '<b>', sub: 'x', locked: false, extra: true }, { label: 'S', pct: 0, sub: 'reset' }, { label: 'W', pct: 5, sub: '' }, 't')[0]).toContain('&lt;b&gt;')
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
