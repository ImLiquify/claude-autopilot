import { expect, test } from 'claude-code/testing'
import { spring } from './grow'
import { lift, navIcon, pillSvg, SECTIONS, sectionOf, TALL } from './panel'

test('panel: an unknown or missing section opens the first one', () => {
  expect([undefined, 'gone', 'tools'].map(k => sectionOf(k).key)).toEqual(['main', 'main', 'tools'])
})

test('panel: the card sets off below the bar and lands exactly on its top, moving evenly with the bar in between', () => {
  for (const from of [1.2, 2.5, 6.75, 11.5, 14, 20]) {
    const tall = Math.max(TALL, from * 1.2), { bottom, height } = lift(from, tall)
    expect(/^\d{1,3}%$/.test(height)).toBe(true) // the app takes whole percentages under 1000
    const top = (h: number) => h - bottom - (h * parseInt(height)) / 100 // the card's top edge under the bar's top, in rows
    expect([from, Math.abs(top(tall)) < 1e-9, top(from) >= from - 1e-9, top(from) - from < 0.15]).toEqual([from, true, true, true])
    for (let h = from; h < tall; h += 0.25) expect(top(h + 0.25)).toBeLessThan(top(h))
  }
})

test('panel: the spring lands without passing its end, whatever the frame rate, and turned round it starts from the speed it had', () => {
  const run = (hz: number, seconds: number, from = 6.75, to = TALL, v = 0) => {
    let s = { h: from, v }, most = from
    for (let i = 0; i < hz * seconds; i++) { s = spring(s.h, s.v, to, 1 / hz); most = Math.max(most, s.h) }
    return { ...s, most }
  }
  for (const hz of [30, 60, 144]) expect([hz, run(hz, 0.6).most <= TALL, TALL - run(hz, 0.6).h < 0.02]).toEqual([hz, true, true])
  expect(Math.abs(run(30, 0.1).h - run(240, 0.1).h)).toBeLessThan(1e-6)
  const half = run(240, 0.1), next = spring(half.h, half.v, 6.75, 1 / 240)
  expect(Math.abs(next.h - half.h - half.v / 240)).toBeLessThan(0.05) // no jolt: a pixel at most from where its old speed would have taken it
})

test('panel: the switch is clay when on, grey when off, and its knob slides only after a press', () => {
  expect(pillSvg(true, true, 1)).not.toBe(pillSvg(true, true, 2)) // each press its own picture, so it always plays
  expect([pillSvg(true).includes('#d97757'), pillSvg(false).includes('#d97757'), pillSvg(true).includes('animation'), pillSvg(true, true).includes('animation')]).toEqual([true, false, false, true])
})

test('panel: every section has its own icon, coloured only while it is open', () => {
  expect(new Set(SECTIONS.map(s => navIcon(s.key, false))).size).toBe(SECTIONS.length)
  for (const s of SECTIONS) expect([navIcon(s.key, true).includes('#d97757'), navIcon(s.key, false).includes('#d97757')]).toEqual([true, false])
})
