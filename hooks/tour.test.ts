import { expect, test } from 'claude-code/testing'
import { newsLine } from './logic'
import { askSvg, GLOW_MS, TOUR } from './tour'

test('tour: every picture is whole, small enough to draw, and stands still for reduced motion', () => {
  for (const s of TOUR) {
    const svg = s.art()
    expect(svg.length).toBeLessThan(40_000) // the app's limit is 131,072
    expect(svg).toContain('prefers-reduced-motion')
    expect(/undefined|NaN/.test(svg)).toBe(false)
    expect((svg.match(/<g[ >]/g) ?? []).length).toBe((svg.match(/<\/g>/g) ?? []).length)
    for (const [, name] of svg.matchAll(/animation:([\w-]+) /g)) expect(svg).toContain(`@keyframes ${name}{`)
  }
})

test('tour: every step says what to do in words, and none asks for a press in the picture', () => {
  for (const s of TOUR) {
    expect(s.text.length).toBeGreaterThan(40)
    expect(/your turn|in the picture/i.test(s.text)).toBe(false)
  }
  expect(TOUR[0]!.text).toMatch(/Press Next/)
  expect(TOUR.at(-1)!.text).toMatch(/press Done\.$/)
})

test('glow: three pulses that end before it is taken away, and a new picture each time', () => {
  const [, sec, delay, times] = /animation:g ([\d.]+)s ease-in-out ([\d.]+)s (\d+) both/.exec(askSvg(1))!
  expect(times).toBe('3')
  expect((Number(sec) * 3 + Number(delay)) * 1000).toBeLessThan(GLOW_MS)
  expect(askSvg(1)).toContain('prefers-reduced-motion')
  expect(askSvg(1) === askSvg(2)).toBe(false)
  expect(/animation|filter/.test(askSvg())).toBe(false) // at rest it is a plain icon
})

test('a change is split into its version, a short opening and the rest', () => {
  expect(newsLine('0.29.0: Swarms. When a job is big, Opus plans it.')).toEqual({ version: '0.29.0', lead: 'Swarms.', text: 'When a job is big, Opus plans it.' })
  expect(newsLine('0.29.0: Fixed: the bar.')).toEqual({ version: '0.29.0', lead: 'Fixed:', text: 'the bar.' })
  expect(newsLine('…and 3 more on GitHub')).toEqual({ version: '', lead: '', text: '…and 3 more on GitHub' })
})
