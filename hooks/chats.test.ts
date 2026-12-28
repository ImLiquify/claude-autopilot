import { expect, test } from 'claude-code/testing'
import { ago, chatNotes, draftNotes, firstWords, keepHidden, parseChats, RECENT_MS } from './chats'
import { CLEAR, FOOT, FRONT, HEAD, heightOf, PEEK } from './stack'

const NOW = Date.parse('2026-12-26T12:00:00Z')
const row = (id: string, state?: string, min = 1, more: object = {}) => ({ sessionId: `local_${id}`, title: `Chat ${id}`, cwd: `C:\\Work\\${id}`, state, lastActivityAt: new Date(NOW - min * 60_000).toISOString(), group: null, link: `claude://claude.ai/epitaxy/local_${id}`, ...more })
const list = (...rows: object[]) => parseChats(JSON.stringify(rows, null, 2))!

test("the app's list becomes notices: waiting, failed and finished chats, newest first; the rest say nothing", () => {
  const rows = list(row('a', 'unread', 9), row('b', 'needs_input', 2), row('c', 'failed', 5), row('d', 'working'), row('e', 'idle'), row('f'), row('g', 'unread', 1, { sideChat: true }))
  expect(chatNotes(rows, {}, NOW).map(c => [c.id, c.kind, c.title, c.where])).toEqual([['local_b', 'needs', 'Chat b', 'b'], ['local_c', 'failed', 'Chat c', 'c'], ['local_a', 'done', 'Chat a', 'a']])
})
test('a note after the list is fine, no chats is an empty list, and anything else leaves the notices as they are', () => {
  expect(parseChats(`${JSON.stringify([row('a', 'unread')])}\n\nSome sessions are not listed.`)!.length).toBe(1)
  expect([parseChats('No other sessions found.'), parseChats('This tool is not enabled here.'), parseChats('[oops]'), parseChats('')]).toEqual([[], undefined, undefined, undefined])
})
test('the project is the sidebar section, else the folder, and nothing for a chat without a project', () => {
  const where = (more: object) => (list(row('a', 'unread', 1, more))[0] as { where: string }).where
  expect([where({ group: { name: 'FocusDay' } }), where({}), where({ cwd: '/home/k/shop/.claude/worktrees/x1' }), where({ cwd: 'C:\\x\\scratch-workspaces\\1\\scratch-2026' })]).toEqual(['FocusDay', 'a', 'shop', ''])
})
test('only a real link to a chat is kept', () => {
  const link = (l: unknown) => (list(row('a', 'unread', 1, { link: l }))[0] as { link?: string }).link
  expect([link('claude://claude.ai/epitaxy/local_ab-12'), link('https://x.example'), link('claude://claude.ai/epitaxy/local_a & calc'), link(undefined)]).toEqual(['claude://claude.ai/epitaxy/local_ab-12', undefined, undefined, undefined])
})
test('a chat that waits or failed stays however old it is; a finished one drops off after a day', () => {
  const old = RECENT_MS / 60_000 + 1
  expect(chatNotes(list(row('a', 'needs_input', 6 * old), row('b', 'failed', old), row('c', 'unread', old), row('d', 'unread', old - 2)), {}, NOW).map(c => c.id)).toEqual(['local_d', 'local_b', 'local_a'])
})
test('a closed notice stays closed until its chat has moved on', () => {
  const closed = { local_a: { kind: 'done' as const, at: NOW - 60_000 }, local_b: { kind: 'needs' as const, at: 1 } }
  const same = list(row('a', 'unread'), row('b', 'needs_input'))
  expect([chatNotes(same, closed, NOW), keepHidden(same, closed) === closed]).toEqual([[], true])
  const again = list(row('a', 'unread', 0), row('b', 'working'))
  expect(chatNotes(again, closed, NOW).map(c => c.id)).toEqual(['local_a'])
  expect(keepHidden(again, closed)).toEqual({}) // b works again: its next question is a new notice
})
test('a chat never sees itself in the list, so it keeps a notice about it that was closed elsewhere until it gets a new message', () => {
  const closed = { local_a: { kind: 'needs' as const, at: 1 } }, asA = list(row('b', 'idle')) // what chat a is told
  expect([keepHidden(asA, closed) === closed, keepHidden([], closed) === closed, keepHidden(asA, closed, true)]).toEqual([true, true, {}])
})
test('a draft shows its first words on one line, cut between two words', () => {
  expect([firstWords('  Make the\n\nlunch  section '), firstWords('Make the lunch section smaller, and add a map', 34), firstWords('x'.repeat(90), 10), firstWords(' \n ')]).toEqual(['Make the lunch section', 'Make the lunch section smaller…', 'xxxxxxxxxx…', ''])
  expect(firstWords(`${'x'.repeat(9)}😀 more`, 10)).toBe('xxxxxxxxx…') // never half a letter
})
test('drafts of the listed chats, newest first, also one an earlier build had taken off the list', () => {
  const rows = list(row('a', 'idle'), row('b', 'working'), row('c', 'unread'), row('d'))
  const notes = draftNotes(rows, { local_a: { text: 'One', at: 1 }, local_c: { text: 'Two', at: 2 }, local_d: { text: 'Three', at: 3 }, local_gone: { text: 'Four', at: 4 } })
  expect(notes.slice(1)).toEqual([{ id: 'local_c', title: 'Chat c', text: 'Two', at: 2, link: 'claude://claude.ai/epitaxy/local_c' }, { id: 'local_a', title: 'Chat a', text: 'One', at: 1, link: 'claude://claude.ai/epitaxy/local_a' }])
})
test('times read in plain words', () => {
  expect([ago(NOW - 5_000, NOW), ago(NOW - 60_000, NOW), ago(NOW - 59 * 60_000, NOW), ago(NOW - 150 * 60_000, NOW), ago(NOW - 25 * 3_600_000, NOW), ago(NOW - 150 * 3_600_000, NOW)]).toEqual(['just now', '1 min ago', '59 min ago', '2h ago', '1 day ago', '6 days ago'])
})
test('folded, the stack is one card and at most two edges tall', () => {
  expect([0, 1, 2, 3, 9].map(n => heightOf(n, false))).toEqual([0, 1, 2, 3, 3].map(n => (n ? FOOT + FRONT - HEAD + PEEK * (n - 1) : 0)))
  expect(heightOf(1, true)).toBe(heightOf(1, false) + CLEAR) // one alone only makes room for Clear all
})
