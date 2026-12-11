import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'
import * as L from './logic'

const PLUGIN = 'autopilot'
const U = { input_tokens: 300, output_tokens: 2, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
const BAND = { component: 'AbovePrompt', props: { hasSurvey: false, isWorking: false, maxRows: 12, bodyColumns: 120, scroll: { offset: 0, bodyRows: 12 }, view: {} } as never } as const
const USAGE = (five: number) => `{"five_hour":{"utilization":${five},"resets_at":"2026-10-19T04:30:00+00:00"},"seven_day":{"utilization":74,"resets_at":"2026-10-22T06:00:00+00:00"}}`

type World = { turns?: number; seen?: { model: string; effort?: unknown }; tool: { result: string; text: string; isError: boolean }; ctx: number; answer: string; five: number; fetches: number; classified: number; down?: boolean; history: string[]; writes: string[]; commands: string[]; appended: string[]; submitted: string[]; graphRuns: string[]; cleanRuns: string[]; cleanOut: Record<string, unknown>; agents: string[]; hasGraph?: boolean; isRepo?: boolean; remote?: string; changelog?: string; handoffModel?: string; compactFocus?: string; noClear?: boolean; cleanFail?: string; life?: string; updateOut?: string; store?: Record<string, unknown>; files: Record<string, string>; clock?: ReturnType<typeof mock.clock> }

async function boot($: Engine, on: On, w: Partial<World> = {}) {
  const world: World = { tool: { result: 'ok', text: 'ok', isError: false }, ctx: 1000, answer: 'NORMAL', five: 76, fetches: 0, classified: 0, history: [], writes: [], commands: [], appended: [], submitted: [], graphRuns: [], cleanRuns: [], cleanOut: {}, agents: [], hasGraph: true, files: {}, ...w }
  world.clock = mock.clock(on, { now: Date.parse('2026-10-19T02:00:00Z') })
  { // a store the test can change behind the mod's back, as another chat would
    const kv = (world.store ??= {})
    if (!('longAt' in kv) && !('long' in kv)) kv.longAt = 150_000 // these tests were written around "Later"; the default (100k) is checked in logic.test
    on('store.get', (_$, e) => ({ value: kv[e.key] }) as never)
    on('store.set', (_$, e) => ((kv[e.key] = e.value), { value: undefined }) as never)
  }
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: world.ctx, window: 200000 }, rateLimits: [] } }) as never)
  on('session.authorize', () => ({ value: { handle: 'h', kind: 'bearer' } }) as never)
  on('http.fetch', (_$, e) => String((e as { url?: string }).url).includes('raw.githubusercontent') ? { value: { status: world.remote ? 200 : 404, ok: !!world.remote, headers: {}, text: !world.remote ? '' : String((e as { url?: string }).url).endsWith('CHANGELOG.md') ? world.changelog ?? '' : `{"version":"${world.remote}"}` } } as never : (world.fetches++, { value: world.down ? { status: 429, ok: false, headers: {}, text: '' } : { status: 200, ok: true, headers: {}, text: USAGE(world.five) } }) as never)
  on('command.register', (_$, e) => ({ value: { command: e.name } }) as never)
  on('model.complete', (_$, e) => String(e.system).includes('handoff note')
    ? (world.handoffModel = e.model, { value: { isAnswered: true, text: 'TOPIC: Old login page\n## Done\n- built the login form', usage: U } }) as never
    : (world.classified++, { value: { isAnswered: true, text: world.answer, usage: U } }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  on('agent.register', (_$, e) => (world.agents.push(e.name), { value: { agent: `autopilot:${e.name}` } }) as never)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.log', () => ({ value: undefined }) as never)
  on('prompt.submit', (_$, e) => (world.submitted.push(e.text), { text: e.text }) as never)
  on('agent.spawn', (_$, e) => ({ model: e.model ?? 'x', agentId: 'a1' }) as never)
  on('session.start', () => ({ cwd: 'C:/demo' }) as never)
  on('turn.start', (_$, e) => ({ turnId: e.turnId }) as never)
  on('turn.complete', () => ({ text: 'done' }) as never)
  on('session.turns', () => ({ value: world.turns ?? 3 }) as never)
  on('session.measure', (_$, e) => ({ changed: e.changed }) as never)
  on('session.messages', () => ({ value: world.history.map(text => ({ role: 'user', text, toolUses: [] })) }) as never)
  on('session.id', () => ({ value: 'old-session' }) as never)
  on('fs.write', (_$, e) => (world.writes.push(e.path), (world.files[e.path] = String((e as { text?: unknown }).text ?? (e as { content?: unknown }).content ?? '')), { value: undefined }) as never)
  on('fs.read', (_$, e) => ({ value: world.files[e.path] ?? Object.entries(world.files).find(([k]) => k.startsWith('*') && e.path.replace(/\\/g, '/').endsWith(k.slice(1)))?.[1] ?? (/plugin\.json$/.test(e.path) ? '{"version":"0.14.1"}' : undefined) }) as never)
  // A real /clear leaves only the start-up (about 20k here); a /compact leaves the summary.
  on('command.run', (_$, e) => { if (e.command === 'clear' && world.noClear) throw new Error('not here'); world.commands.push(e.command); if (e.command === 'clear') world.ctx = 20_000; if (e.command === 'compact') world.ctx = 60_000; return { text: '' } as never })
  on('session.compact', (_$, e) => (world.commands.push('compact'), (world.compactFocus = e.instructions), (world.ctx = 60_000), { messages: [{ role: 'user', text: 'summary', toolUses: [] }] }) as never)
  on('model.fork', () => (world.handoffModel = 'fork', { value: { isAnswered: true, text: 'TOPIC: Old login page\n## Done\n- built the login form', usage: U } }) as never)
  on('session.append', async (_$, e, next) => (world.appended.push(JSON.stringify(e.message)), next(e)))
  on('prompt.fill', () => ({ isFilled: true }) as never)
  on('session.cwd', () => ({ value: 'C:/xampp/htdocs/Demo' }) as never)
  on('fs.exists', (_$, e) => ({ value: /\.git$/.test(e.path) ? world.isRepo !== false : !!world.hasGraph }) as never)
  on('process.run', (_$, e) => {
    const clean = String(e.argv[1] ?? '').endsWith('clean.js')
    if (clean || e.argv[2] === 'uninstall') world.cleanRuns.push(e.argv.slice(clean ? 2 : 0).join(' '))
    else if (e.argv[0] !== 'node') world.graphRuns.push(`${e.argv.join(' ')} @ ${e.init?.cwd}`)
    if (clean && world.cleanFail) return { value: { exitCode: 1, stdout: '', stderr: world.cleanFail } } as never
    if (e.argv[2] === 'update' && world.updateOut) return { value: { exitCode: 0, stdout: world.updateOut, stderr: '' } } as never
    if (String(e.argv[1] ?? '').endsWith('lifetime.js')) return { value: { exitCode: world.life === undefined ? 1 : 0, stdout: world.life ?? '', stderr: '' } } as never
    return { value: { exitCode: 0, stdout: clean ? JSON.stringify(world.cleanOut[String(e.argv[2])] ?? {}) : '', stderr: '' } } as never
  })
  on('tool.call', () => world.tool as never)
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'engine', scope: 'shared' }] }) as never)
  on('turn.step', async function* (_$, e) {
    world.seen = { model: e.model, effort: e.effort }
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never
  })
  await $.session.start({ source: 'startup', cwd: 'C:\\demo', surface: 'terminal', isInteractive: true } as never)
  last = world
  return world
}

let last: World
const say = ($: Engine, text: string, kind = 'composer') => $.prompt.submit({ text, origin: { kind }, wait: false } as never)
async function step($: Engine, effort = 'medium', model = 'claude-opus-5-5') {
  for await (const _ of $.turn.step({ turnId: 't1', index: 0, model, effort, messageCount: 1 } as never)) { /* drain */ }
  return last.seen!
}

// The bar's drawn cards, not counting the on/off switch pictures (alt On or Off).
const cardCount = async (ui: { findAll: (q: never) => Promise<unknown[]> }) => ((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).filter(x => !['On', 'Off', ''].includes(x.props.alt ?? '-')).length
// The desktop band renames its buttons and switch click layers after each press (key~n): an element's key as drawn now.
const keyOf = async (ui: { findAll: (q: never) => Promise<unknown[]> }, key: string) => {
  const all = [...((await ui.findAll({ type: 'Button' } as never)) as { key?: string }[]), ...((await ui.findAll({ type: 'Client' } as never)) as { key?: string }[])]
  return all.find(x => x.key?.replace(/~\d+$/, '') === key)?.key ?? key
}
// A switch is pressed by clicking its picture (the Client laid over it); the word beside it is plain text.
const flip = async (ui: { post: (d: never, s?: never) => Promise<void>; findAll: (q: never) => Promise<unknown[]> }, key: string) => ui.post({ press: true } as never, { in: await keyOf(ui, `${key}-hit`) } as never)
const word = async (ui: { find: (q: never) => Promise<unknown>; findAll: (q: never) => Promise<unknown[]> }, key: string) => {
  const n = (await ui.find({ key: await keyOf(ui, key) } as never)) as { text?: string; props?: { label?: string } } | undefined
  return n?.props?.label ?? n?.text
}
const switchAlt = async (ui: { findAll: (q: never) => Promise<unknown[]> }) => ((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).find(x => x.props.alt === 'On' || x.props.alt === 'Off')?.props.alt

test('Haiku picks model and effort; the run is exactly that pick', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS MEDIUM' })
  await say($, 'Review the subtle locking logic in the payment queue and tidy it')
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'medium' })
  w.answer = 'SONNET HIGH'
  await say($, 'Write tests for every endpoint in the users module please')
  // The chat's cache is on Opus: the effort follows the pick, the model does not move down mid-chat.
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('a chat that starts on a routine job runs on Sonnet, and moves up when a later message needs Opus', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM' })
  await say($, 'Write tests for every endpoint in the users module please')
  expect(await step($, 'max')).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  w.answer = 'OPUS HIGH'
  await say($, 'Plan the move of the billing service to the new queue')
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('the check can pick xhigh, and Max effort caps it', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS XHIGH SOLO' })
  await say($, 'Design the sync protocol for offline edits with conflict resolution')
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'xhigh' })
  w.store!.maxEffort = 'high'
  await say($, 'Now the same for the shared calendar')
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('max effort set later (or in another chat) caps a HEAVY route at high', async ($, on) => {
  const w = await boot($, on, { answer: 'HEAVY', store: {} })
  w.store!.maxEffort = 'high' // set in another chat after this one started
  await say($, 'Build a frame-by-frame WebGL particle animation for the landing page hero')
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('NORMAL prompt runs on Sonnet medium; max is capped to xhigh even with routing off', async ($, on) => {
  await boot($, on, { answer: 'NORMAL' })
  await say($, 'Add a dark mode toggle to the settings page please')
  expect(await step($, 'max')).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  await $.command.run({ command: 'route', args: 'off', origin: { kind: 'composer' } } as never)
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'xhigh' })
})

test('prefix override skips the check, short follow-ups are checked too, machine prompts are left alone', async ($, on) => {
  const w = await boot($, on, { answer: 'TRIVIAL' })
  await say($, '!opus rename this variable everywhere in the file')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
  expect(w.classified).toBe(0)
  await say($, 'yes go on')
  expect(w.classified).toBe(1)
  await say($, '<task-notification>done</task-notification> and some more text here')
  expect(w.classified).toBe(1)
})

test('search helpers go to Haiku; other helpers and named models keep theirs', async ($, on) => {
  await boot($, on)
  const spawn = async (a: object) => ((await $.agent.spawn({ description: 'd', prompt: 'x', ...a } as never)) as { model: string }).model
  expect(await spawn({ subagentType: 'Explore' })).toBe('claude-haiku-5-5')
  expect(await spawn({ subagentType: 'general-purpose' })).toBe('x')
  expect(await spawn({ subagentType: 'claude-code-guide' })).toBe('x')
  expect(await spawn({ subagentType: 'Explore', model: 'opus' })).toBe('opus')
})

test('escalation: the same command failing twice steps Sonnet medium up to Sonnet high', async ($, on) => {
  await boot($, on, { answer: 'NORMAL', tool: { result: 'fail', text: 'Error', isError: true } })
  await say($, 'Make the failing date parser tests pass please')
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  expect((await step($)).model).toBe('claude-sonnet-5-5')
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  expect(await step($, 'max')).toEqual({ model: 'claude-sonnet-5-5', effort: 'high' })
})

test('on Opus a correction does not raise the effort: the check decides (look-and-feel stays medium, a failed bug fix goes high)', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS MEDIUM SOLO' })
  await say($, 'Restyle the menu page header')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'medium' })
  w.answer = 'OPUS MEDIUM SOLO RETRY'
  await say($, 'no, the straws are supposed to be black')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'medium' })
  await say($, 'it is still wrong')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'medium' })
  w.answer = 'OPUS HIGH SOLO RETRY'
  await say($, 'the login still does not work after your fix')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('a correction never steps up by itself: the check rates the corrected request', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM SOLO SAME' })
  await say($, 'Add a date field to the form')
  expect(await step($, 'medium', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  await say($, 'that is wrong, this is not how I wanted it, the date field should be beside the name')
  expect(await step($, 'medium', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  await say($, 'still broken, does not work')
  expect(await step($, 'medium', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
})

test('a new task moves down to Sonnet in a short chat; within the same task the model stays', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS MEDIUM SOLO' })
  await say($, 'Redesign the pricing page so the plans compare clearly')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'medium' })
  w.answer = 'SONNET LOW SOLO SAME'
  await say($, 'make the heading a bit bigger')
  expect((await step($)).model).toBe('claude-opus-5-5')
  w.answer = 'SONNET LOW SOLO NEW'
  await say($, 'What does the --force flag of git push do?')
  expect(await step($)).toEqual({ model: 'claude-sonnet-5-5', effort: 'low' })
})

test('model lock: a long chat on Opus stays on Opus; effort still follows the task', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL', ctx: 160_000 })
  await say($, 'Check the claude-dashboard plugin for problems')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'medium' })
  w.answer = 'TRIVIAL'
  await say($, 'What does the README say about the install command?')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'low' }) // a quick question runs at low, on the locked model
})

test('a new lighter task in a locked chat below the "different task" size stays on its model, with no shortening', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS MEDIUM SOLO', ctx: 90_000, history: ['Redesign the pricing page'] })
  await say($, 'Redesign the pricing page')
  expect((await step($)).model).toBe('claude-opus-5-5')
  w.answer = 'SONNET LOW SOLO NEW'
  const r = await say($, 'Rename the variable cnt to count in utils.ts')
  expect(r).not.toMatchObject({ drop: expect.anything() })
  expect(w.commands).toEqual([])
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'low' })
})

test('a new task in a locked Opus chat that only needs Sonnet: shortened in place, then runs on Sonnet', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS MEDIUM SOLO', ctx: 125_000, history: ['Redesign the pricing page'] })
  await say($, 'Redesign the pricing page')
  expect((await step($)).model).toBe('claude-opus-5-5')
  w.answer = 'SONNET LOW SOLO SAME'
  await say($, 'make the heading a bit bigger')
  expect((await step($)).model).toBe('claude-opus-5-5') // same task: the warm cache wins
  w.answer = 'SONNET LOW SOLO NEW'
  const r = await say($, 'Rename the variable cnt to count in utils.ts')
  expect(r).toMatchObject({ drop: expect.stringContaining('new task') })
  for (let i = 0; i < 50 && !w.submitted.includes('Rename the variable cnt to count in utils.ts'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  expect(await step($)).toEqual({ model: 'claude-sonnet-5-5', effort: 'low' })
})

test('model lock: a long Sonnet chat that needs Opus is shortened in place, then runs on Opus (no full cache re-write, no lost context)', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM', ctx: 125_000, history: ['Add the payments settings page'] })
  await say($, 'Add the payments settings page')
  expect((await step($, 'medium', 'claude-sonnet-5-5')).model).toBe('claude-sonnet-5-5')
  w.answer = 'OPUS HIGH'
  const r = await say($, 'Plan the architecture of the new payments service')
  expect(r).toMatchObject({ drop: expect.stringContaining('this chat was on Sonnet') })
  for (let i = 0; i < 50 && !w.submitted.includes('Plan the architecture of the new payments service'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact']) // same chat: never /clear
  expect(w.compactFocus).toContain('stated preferences')
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('stuck mid-turn in a long chat: no pop-up to do it yourself, the next message shortens the chat and runs on Opus', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET HIGH', ctx: 145_000, history: ['Make the date parser tests pass'], tool: { result: 'fail', text: 'Error', isError: true } })
  await say($, 'Make the date parser tests pass')
  expect((await step($, 'high', 'claude-sonnet-5-5')).model).toBe('claude-sonnet-5-5')
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  expect((await step($, 'high', 'claude-sonnet-5-5')).model).toBe('claude-sonnet-5-5') // mid-turn: no 100k cache re-write
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false } as never)
  const r = await say($, 'ok try again')
  expect(r).toMatchObject({ drop: expect.stringContaining('this chat was on Sonnet') })
  for (let i = 0; i < 50 && !w.submitted.includes('ok try again'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('banner is live: the card is drawn and the numbers refresh every minute without typing', async ($, on) => {
  const w = await boot($, on)
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: PLUGIN, surface, ...BAND })
    expect(await ui.find({ key: await keyOf(ui, 'banner') } as never)).toBeDefined()
    await ui.unmount()
  }
  const before = w.fetches
  await w.clock!.advance(30_000)
  expect(w.fetches).toBe(before + 1)
  await w.clock!.advance(15_000)
  expect(w.fetches).toBe(before + 1) // idle: the endpoint is read every 30 s
  await w.clock!.advance(15_000)
  expect(w.fetches).toBe(before + 2)
  w.down = true // the server says "too many requests": reads pause for two minutes
  await w.clock!.advance(30_000)
  const paused = w.fetches
  await w.clock!.advance(90_000)
  expect(w.fetches).toBe(paused)
})

test('each turn reads usage as it starts, the baseline for the chat share', async ($, on) => {
  const w = await boot($, on)
  const before = w.fetches
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  expect(w.fetches).toBeGreaterThan(before)
})

test('a new task in a long chat runs /compact with a short summary, never /clear, and the message continues', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  const r = await say($, 'Now write a CSV export for the reports screen')
  expect(r).toMatchObject({ drop: expect.stringContaining('new task in a long chat') })
  for (let i = 0; i < 50 && !w.submitted.includes('Now write a CSV export for the reports screen'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  expect(w.compactFocus).toContain('new, unrelated task')
  expect(w.compactFocus).toContain('run, built and tested') // a fresh start must not forget how to start the server or run the tests
  expect(w.writes.some(p => /handoffs/.test(p))).toBe(false)
})

test('Compact + Clear: a new task clears the chat and starts from a full handoff note, then the message continues', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages', 'Use red text under each field, never a popup'], store: { shortenHow: 1 } })
  w.tool = { result: 'ok', text: 'ok', isError: false }
  await $.tool.call({ tool: 'Edit', file_path: 'C:/demo/login.tsx', old_string: 'a', new_string: 'b' } as never)
  const r = await say($, 'Now write a CSV export for the reports screen')
  expect(r).toMatchObject({ drop: expect.stringContaining('Starting fresh') })
  for (let i = 0; i < 50 && !w.submitted.includes('Now write a CSV export for the reports screen'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['clear'])
  expect(w.handoffModel).toBe('fork') // the chat's own model writes it, reading the chat from cache
  const note = w.appended.join('')
  expect(note).toContain('built the login form') // the checklist the model filled in
  expect(note).toContain('Use red text under each field, never a popup') // the user's own words, copied by the mod
  expect(note).toContain('C:/demo/login.tsx') // every edited file
  expect(note).toContain('claude --resume old-session') // where the whole old chat is saved
  expect(w.writes.some(p => /handoffs[\\/].*old-login-page\.md$/.test(p))).toBe(true)
})

test('Compact + Clear: when the clear is refused, the chat is compacted instead and the message still continues', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'], store: { shortenHow: 1 }, noClear: true })
  await say($, 'Now write a CSV export for the reports screen')
  for (let i = 0; i < 50 && !w.submitted.includes('Now write a CSV export for the reports screen'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  expect(w.submitted).toContain('Now write a CSV export for the reports screen')
})

test('Compact + Clear: a long chat on the same task is still only compacted', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL SAME', ctx: 210_000, history: ['Finish the login page validation messages'], store: { shortenHow: 1, longAt: 100_000 } })
  await say($, 'also make the error text a bit bigger')
  for (let i = 0; i < 50 && w.commands.length === 0; i++) await w.clock!.advance(10)
  expect(w.commands).not.toContain('clear')
})

test('trim: with the setting on, a noisy command reaches Claude collapsed; off (the default), untouched; helpers never', async ($, on) => {
  const noisy = ['npm install', ...Array(400).fill('fetching packages...'), 'ERROR: missing peer dep', 'added 120 packages'].join('\n')
  const w = await boot($, on, { store: { trim: 'on' } })
  w.tool = { result: { stdout: noisy, stderr: '', interrupted: false }, text: noisy, isError: false } as never
  const r = await $.tool.call({ tool: 'Bash', command: 'npm install' } as never) as { result: { stdout: string } }
  expect(r.result.stdout.split('\n').length).toBeLessThan(10)
  expect(r.result.stdout).toContain('repeated 399 more times')
  expect(r.result.stdout).toContain('ERROR: missing peer dep')
  const sub = await $.tool.call({ tool: 'Bash', command: 'npm install', agentId: 'a1' } as never) as { result: { stdout: string } }
  expect(sub.result.stdout).toBe(noisy)
  w.store!.trim = undefined
  const off = await $.tool.call({ tool: 'Bash', command: 'npm install' } as never) as { result: { stdout: string } }
  expect(off.result.stdout).toBe(noisy)
})

test('fresh start stays off for short chats, same-task messages and /fresh off', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 60_000, history: ['Finish the login page validation messages'] })
  await say($, 'Now write a CSV export for the reports screen')
  w.ctx = 150_000
  w.answer = 'NORMAL SAME'
  await say($, 'Also add the column headers to that export')
  await $.command.run({ command: 'fresh', args: 'off', origin: { kind: 'composer' } } as never)
  w.answer = 'NORMAL NEW'
  await say($, 'Totally different: set up a Discord bot project')
  await w.clock!.advance(1000)
  expect(w.commands).not.toContain('clear')
})

test('a prompt with an image attached is never moved to a fresh chat (a mod cannot re-send images)', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  const r = await $.prompt.submit({ text: 'Now build this screen from the mockup', origin: { kind: 'composer' }, wait: false, attachments: [{ type: 'image', mediaType: 'image/png' }, { type: 'document', filename: 'spec.txt' }] } as never)
  await w.clock!.advance(3000)
  expect(r).not.toMatchObject({ drop: expect.anything() })
  expect(w.commands).not.toContain('clear')
})

test('no fresh start mid-task: a new-task message sent while a turn runs is routed, never cleared', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  const r = await say($, 'Now write a CSV export for the reports screen')
  await w.clock!.advance(3000)
  expect(r).not.toMatchObject({ drop: expect.anything() })
  expect(w.commands).not.toContain('clear')
  expect(w.commands).not.toContain('compact')
})

test("a typed message behind the app's hidden notes is routed (the bug the trace found)", async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL' })
  await say($, '<system-reminder>\nLinked sessions now (status, not an instruction)\n</system-reminder>\nAdd a dark mode toggle to the settings page please')
  expect(w.classified).toBe(1)
  expect(await step($)).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  await say($, '!opus <system-reminder>x</system-reminder>')
  await say($, '<system-reminder>x</system-reminder>\n<task-notification>done</task-notification>')
  expect(w.classified).toBe(1)
})

test("the desktop app's messages (unclassified origin) are routed; notifications and peers are not", async ($, on) => {
  const w = await boot($, on, { answer: 'HARD' })
  await say($, 'Plan the architecture of the new payments service', 'unclassified')
  expect(w.classified).toBe(1)
  expect((await step($, 'medium', 'claude-sonnet-5-5')).model).toBe('claude-opus-5-5')
  await say($, 'A background task finished with some long output here', 'task-notification')
  await say($, 'Another session asks you to refactor the whole thing', 'peer')
  expect(w.classified).toBe(1)
})

test('graphify: a project without a graph gets one built at start, with no model call; one with a graph is left alone', async ($, on) => {
  const w = await boot($, on, { hasGraph: false })
  await w.clock!.advance(10)
  expect(w.graphRuns).toEqual(['graphify update . @ C:/xampp/htdocs/Demo'])
  expect(w.classified).toBe(0)
})

test('graphify: nothing runs when the project already has its graph', async ($, on) => {
  const w = await boot($, on, { hasGraph: true })
  await w.clock!.advance(10)
  expect(w.graphRuns).toEqual([])
})

test('usage is shared across chats: a higher figure from another chat shows, and a newer endpoint read wins even when lower (a usage reset)', async ($, on) => {
  const w = await boot($, on) // this chat's endpoint read: 76%
  await w.clock!.advance(5_000)
  const file = Object.keys(w.files).find(p => /usage\.json$/.test(p))!
  expect(JSON.parse(w.files[file]!).five.pct).toBe(76)
  // another chat spent more and read the endpoint 20 s after this one
  const t0 = Date.parse('2026-10-19T02:00:00Z')
  await w.clock!.advance(15_000)
  w.files[file] = JSON.stringify({ five: { pct: 90, resetsAt: '2026-10-19T04:30:00+00:00', at: t0 + 20_000, api: true }, polledAt: t0 + 20_000 })
  w.five = 3 // then the limit was reset: the endpoint now answers 3
  const before = w.fetches
  await w.clock!.advance(10_000) // 30 s since this chat's read, 10 s since the other's: no read needed
  expect(w.fetches).toBe(before)
  await w.clock!.advance(25_000) // now due: the endpoint answers 3 and replaces the shared 90
  expect(w.fetches).toBe(before + 1)
  const five = JSON.parse(w.files[file]!).five
  expect(five.pct).toBe(3)
  expect(five.at).toBeGreaterThan(t0 + 20_000)
})

test('an expensive chat waits for a new task: a correction stays, the next new task moves', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL SAME', ctx: 170_000, history: ['Swap the sweet and sour photo on the menu'] })
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false } as never)
  const r = await say($, 'you did not change it, the one on the website is still the old photo')
  await w.clock!.advance(3000)
  expect(r).not.toMatchObject({ drop: expect.anything() })
  expect(w.commands).not.toContain('clear')
  w.answer = 'NORMAL NEW'
  const r2 = await say($, 'Now write a CSV export for the reports screen')
  expect(r2).toMatchObject({ drop: expect.stringContaining('new task in a long chat') })
})

test('a prompt naming an image the app attached as text stays in the chat', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  const r = await say($, 'Use this photo for the hero [Image: source: C:\Temp\images\1.png]')
  await w.clock!.advance(3000)
  expect(r).not.toMatchObject({ drop: expect.anything() })
  expect(w.commands).not.toContain('clear')
})

test('main replies never run on Haiku: a HAIKU answer runs on Sonnet low', async ($, on) => {
  await boot($, on, { answer: 'HAIKU LOW' })
  await say($, 'Fix the typo in the footer: Copyrigth')
  expect(await step($, 'low')).toEqual({ model: 'claude-sonnet-5-5', effort: 'low' })
})

test('Max effort is the only ceiling: Claude Code set to low does not hold a high pick down', async ($, on) => {
  await boot($, on, { store: { maxEffort: 'high' }, answer: 'OPUS HIGH' })
  await say($, 'Plan the new payments service')
  expect(await step($, 'low')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
  await say($, '!extra Now the heaviest version')
  expect(await step($, 'low')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('start size is per chat: a 95k first reply counts as 0k, so the model does not lock', async ($, on) => {
  const store: Record<string, unknown> = {}
  const w = await boot($, on, { store, turns: 1, answer: 'SONNET MEDIUM', ctx: 95_000 })
  await $.session.measure({ context: { tokens: 95_000, window: 200_000 }, rateLimits: [], changed: ['context'] } as never)
  expect(store['base:other']).toBe(95_000)
  await say($, 'Add a settings page')
  expect(await step($)).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  w.ctx = 120_000 // 25k of growth: still free
  w.answer = 'OPUS MEDIUM'
  await say($, 'Plan the billing rewrite')
  expect((await step($)).model).toBe('claude-opus-5-5')
})

test('a big first reply does not raise the start size: the smallest start seen is kept, so its extra counts as chat', async ($, on) => {
  const store: Record<string, unknown> = { base: 60_000 }
  const w = await boot($, on, { store, turns: 1, answer: 'OPUS MEDIUM', ctx: 110_000 })
  await $.session.measure({ context: { tokens: 110_000, window: 200_000 }, rateLimits: [], changed: ['context'] } as never)
  expect(store['base:other']).toBe(60_000) // the old shared figure is carried over, then kept per app
  await say($, 'Plan the billing rewrite')
  expect((await step($)).model).toBe('claude-opus-5-5')
  w.answer = 'SONNET MEDIUM'
  await say($, 'Add a settings page')
  expect((await step($)).model).toBe('claude-opus-5-5') // 50k of chat: locked, no switch that re-writes the cache
})

test('a reopened chat keeps the last measured start size', async ($, on) => {
  const store: Record<string, unknown> = { base: 60_000 }
  await boot($, on, { store, ctx: 120_000 })
  await $.session.measure({ context: { tokens: 120_000, window: 200_000 }, rateLimits: [], changed: ['context'] } as never)
  expect(store.base).toBe(60_000)
})

test('a cold cache frees the model: over an hour away it may leave Opus, under an hour it stays locked', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH', ctx: 45_000, history: ['Plan the rewrite'] })
  await say($, 'Plan the rewrite')
  await step($)
  w.ctx = 100_000 // 55k of chat: locked
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false } as never)
  w.answer = 'SONNET LOW SAME'
  await w.clock!.advance(1_800_000)
  await say($, 'Rename the helper in that file')
  expect((await step($)).model).toBe('claude-opus-5-5')
  await w.clock!.advance(1_800_001 + 1_800_000)
  await say($, 'Rename the other helper as well')
  expect((await step($)).model).toBe('claude-sonnet-5-5')
})

test('a typed /compact frees the model for the next message, once', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH', ctx: 45_000, history: ['Plan the rewrite'] })
  await say($, 'Plan the rewrite')
  await step($)
  w.ctx = 100_000
  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'x', toolUses: [] }] } as never)
  w.ctx = 100_000 // still past the lock after the summary
  w.answer = 'SONNET LOW SAME'
  await say($, 'Rename the helper in that file')
  expect((await step($)).model).toBe('claude-sonnet-5-5')
  w.answer = 'OPUS HIGH SAME'
  await say($, 'Rename the other helper as well')
  expect(await step($)).toEqual({ model: 'claude-sonnet-5-5', effort: 'high' })
})

test('moving up in a long chat shortens it in place, then runs on the new model', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM', history: ['Restart the dev server'] })
  await say($, 'Restart the dev server')
  expect((await step($)).model).toBe('claude-sonnet-5-5')
  w.answer = 'OPUS HIGH'
  w.ctx = 125_000 // 80k of chat: locked, so a switch would re-write it all
  const r = await say($, 'Now work out why the checkout total is wrong after a coupon')
  expect(r).toMatchObject({ drop: expect.stringContaining('this chat was on Sonnet') })
  for (let i = 0; i < 50 && !w.submitted.includes('Now work out why the checkout total is wrong after a coupon'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('coding team: three agent types are registered and /team hands the goal to the chat', async ($, on) => {
  const w = await boot($, on)
  for (let i = 0; i < 20 && w.agents.length < 3; i++) await w.clock!.advance(10) // set up in the background
  expect(w.agents.slice(0, 3)).toEqual(['builder', 'tester', 'reviewer'])
  const r = await $.command.run({ command: 'team', args: 'add a CSV export' } as never)
  expect((r as { text?: string }).text).toBe('Coding team started on: add a CSV export')
  await w.clock!.advance(400)
  expect(w.submitted.at(-1)).toContain('autopilot:reviewer with the goal')
  expect(w.submitted.at(-1)).toContain('add a CSV export')
})

test('the gear shows the effort buttons in the same row, with no drawing swapped in; picking one closes them', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'gear') } as never)
  expect(await cardCount(ui)).toBe(2) // only the bar's two cards, nothing swapped in
  await ui.press({ key: await keyOf(ui, 'high') } as never)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'high') } as never)).toBeUndefined()
  expect(w.store!.maxEffort).toBe('high')
  await ui.unmount()
})

test('All chats in Settings turns Autopilot off everywhere: the card goes, prompts and steps are left alone, and it turns back on', async ($, on) => {
  const w = await boot($, on, { store: {}, answer: 'OPUS HIGH' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await flip(ui, 'p-all')
  expect((await word(ui, 'power'))).toBe('Autopilot · off in all chats')
  expect(w.store!.off).toBe(true)
  expect(await cardCount(ui)).toBe(0) // the card is gone, the switch stays
  const before = w.classified
  await say($, 'Refactor the payment queue locking and add tests for it')
  expect(w.classified).toBe(before)
  expect(await step($, 'medium', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  await flip(ui, 'p-all')
  expect(w.store!.off).toBe(false)
  expect(await cardCount(ui)).toBe(2)
  await ui.unmount()
})

test('the Autopilot button turns it off in this chat only; All chats lives in Settings', async ($, on) => {
  const w = await boot($, on, { store: {}, answer: 'OPUS HIGH' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const label = (key: string) => word(ui, key)
  expect(await label('power')).toBe('Autopilot')
  expect(await ui.find({ key: await keyOf(ui, 'p-all-b') } as never)).toBeUndefined() // only inside Settings
  await flip(ui, 'power')
  expect(w.store!.off).toBeUndefined() // other chats are untouched
  expect(await label('power')).toBe('Autopilot')
  expect(await switchAlt(ui)).toBe('Off')
  expect(await cardCount(ui)).toBe(0) // the card is gone, the switch stays
  const before = w.classified
  await say($, 'Refactor the payment queue locking and add tests for it')
  expect(w.classified).toBe(before)
  expect(await step($, 'medium', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  await w.clock!.advance(6000) // the shared poll must not turn it back on
  expect(await switchAlt(ui)).toBe('Off')
  await flip(ui, 'power')
  expect(await label('power')).toBe('Autopilot')
  expect(await switchAlt(ui)).toBe('On')
  expect(await cardCount(ui)).toBe(2)
  await ui.unmount()
})

test('a very long chat on the same task is shortened in place with /compact, never cleared, and the message continues', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL SAME', ctx: 250_000, history: ['Finish the login page validation messages'] })
  const r = await say($, 'Now make the error text red under each field')
  expect(r).toMatchObject({ drop: expect.stringContaining('passed 150k') })
  for (let i = 0; i < 50 && !w.submitted.includes('Now make the error text red under each field'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  expect(w.handoffModel).toBeUndefined() // no note: the chat keeps its own summary
})

test('the long-chat limit can be turned off in settings', async ($, on) => {
  const w = await boot($, on, { store: { long: 'off' }, answer: 'NORMAL SAME', ctx: 250_000, history: ['Finish the login page validation messages'] })
  const r = await say($, 'Now make the error text red under each field')
  await w.clock!.advance(1000)
  expect(r).not.toMatchObject({ drop: expect.anything() })
  expect(w.commands).not.toContain('clear')
})

test('settings: ⚙ beside ＋ opens a card of On/Off options and sizes, saved for every chat; reset puts the defaults back', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  expect(await ui.find({ key: await keyOf(ui, 'p-ask-b') } as never)).toBeUndefined()
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  expect((await word(ui, 'p-ask-b'))).toBe('Off') // automatic by default
  expect((await word(ui, 'p-stepup-b'))).toBe('On')
  await flip(ui, 'p-ask')
  expect(w.store!.ask).toBe('on')
  expect((await ui.find({ type: 'Button', key: await keyOf(ui, 'longAt-150000') } as never))?.props.label).toBe('✓ Later')
  await ui.press({ key: await keyOf(ui, 'longAt-0') } as never)
  expect(w.store!.longAt).toBe(0)
  expect((await ui.find({ type: 'Button', key: await keyOf(ui, 'longAt-0') } as never))?.props.label).toBe('✓ Never')
  await flip(ui, 'p-route')
  expect(w.store!.mode).toBe('off')
  await ui.press({ key: await keyOf(ui, 'reset-b') } as never)
  expect(w.store).toMatchObject({ ask: 'off', longAt: 100_000, mode: 'auto', maxEffort: 'xhigh' })
  await ui.press({ key: await keyOf(ui, 'prefs-done') } as never)
  expect(await ui.find({ key: await keyOf(ui, 'p-ask-b') } as never)).toBeUndefined()
  await ui.unmount()
})

test('desktop: Settings options are switches; a click on one flips it, slides it, and Settings stays open', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'prefs') } as never)).toBeDefined() // the ⚙ that opened Settings stays
  const pics = async () => (await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string; source?: string } }[]
  const ons = (await pics()).filter(x => x.props.alt === 'On').length
  expect(await word(ui, 'p-ask-b')).toBe('Off')
  await flip(ui, 'p-ask')
  expect(w.store!.ask).toBe('on')
  expect((await pics()).filter(x => x.props.alt === 'On').length).toBe(ons + 1)
  expect((await pics()).filter(x => x.props.source?.includes('animation:sw-move')).length).toBe(1) // only the pressed switch slides
  expect(await word(ui, 'p-ask-b')).toBe('On')
  expect(await ui.find({ key: 'prefs-card' } as never)).toBeDefined() // Settings stays open
  await ui.unmount()
})

test('desktop: a press renames the band buttons and switch click layers, so the app has nothing clicked to scroll back to; the terminal keeps its keys', async ($, on) => {
  await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const gear = await keyOf(ui, 'prefs')
  await ui.press({ key: gear } as never)
  expect(await ui.find({ type: 'Button', key: gear } as never)).toBeUndefined()
  const hit = await keyOf(ui, 'p-ask-hit')
  await flip(ui, 'p-ask')
  expect(await ui.find({ type: 'Client', key: hit } as never)).toBeUndefined()
  expect(await ui.find({ type: 'Client', key: await keyOf(ui, 'p-ask-hit') } as never)).toBeDefined()
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'prefs') } as never)).toBeDefined()
  expect(await word(ui, 'p-ask-b')).toBe('On')
  await ui.unmount()
  const term = await $.ui.mount({ plugin: PLUGIN, surface: 'terminal', ...BAND })
  await flip(term, 'power')
  expect(await term.find({ type: 'Client', key: 'power-hit' } as never)).toBeDefined()
  await term.unmount()
})

for (const surface of ['terminal', 'vscode', 'mobile'] as const) test(`settings on ${surface}: each option flips and saves, by its switch or, where none is clickable, its On/Off button`, async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface, ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  const press = (key: string) => (surface === 'terminal' ? flip(ui, key) : ui.press({ key: `${key}-b` } as never))
  expect(await word(ui, 'p-ask-b')).toMatch(/^(○ )?Off$/)
  await press('p-ask')
  expect(w.store!.ask).toBe('on')
  expect(await word(ui, 'p-ask-b')).toMatch(/^(● )?On$/)
  await press('p-route')
  expect(w.store!.mode).toBe('off')
  await ui.unmount()
})

test('ask first: a card waits; Keep going sends the message here, nothing is compacted', async ($, on) => {
  const w = await boot($, on, { store: { ask: 'on' }, answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const r = await say($, 'Now write a CSV export for the reports screen')
  expect(r).toMatchObject({ drop: expect.stringContaining('suggests shortening') })
  await w.clock!.advance(1000)
  expect(w.commands).toEqual([])
  await ui.press({ key: await keyOf(ui, 'keep') } as never)
  await w.clock!.advance(100)
  expect(w.submitted).toContain('Now write a CSV export for the reports screen')
  expect(w.commands).toEqual([])
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'keep') } as never)).toBeUndefined()
  await ui.unmount()
})

test('ask first on a move down: Keep going here stays on the chat model, and the bar shows that model', async ($, on) => {
  const w = await boot($, on, { store: { ask: 'on' }, answer: 'OPUS MEDIUM SOLO', ctx: 150_000, history: ['Redesign the pricing page'] })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await say($, 'Redesign the pricing page')
  expect((await step($)).model).toBe('claude-opus-5-5')
  w.answer = 'SONNET LOW SOLO NEW'
  const r = await say($, 'What does the --force flag of git push do?')
  expect(r).toMatchObject({ drop: expect.stringContaining('suggests shortening') })
  await w.clock!.advance(1000)
  await ui.press({ key: await keyOf(ui, 'keep') } as never)
  await w.clock!.advance(100)
  expect(w.commands).toEqual([])
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'low' })
  await ui.unmount()
})

test('ask first also covers the move up: a Shorten card, nothing compacted; Keep going here runs it on Opus in this chat', async ($, on) => {
  const w = await boot($, on, { store: { ask: 'on' }, answer: 'SONNET MEDIUM', ctx: 125_000, history: ['Add the payments settings page'] })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await say($, 'Add the payments settings page')
  await step($, 'medium', 'claude-sonnet-5-5')
  w.answer = 'OPUS HIGH'
  const r = await say($, 'Plan the architecture of the new payments service')
  expect(r).toMatchObject({ drop: expect.stringContaining('suggests shortening') })
  await w.clock!.advance(1000)
  expect(w.commands).toEqual([])
  expect(await ui.find({ type: 'Text', text: /this chat was on Sonnet/ } as never)).toBeDefined()
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'fresh') } as never)).toMatchObject({ props: { label: 'Shorten' } })
  await ui.press({ key: await keyOf(ui, 'keep') } as never)
  await w.clock!.advance(100)
  expect(w.submitted).toContain('Plan the architecture of the new payments service') // re-sent by the mod, so not routed again
  expect(w.commands).toEqual([])
  expect(await step($, 'max', 'claude-sonnet-5-5')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
  await ui.unmount()
})

test('ask first, Shorten: the chat is compacted in place and the message continues', async ($, on) => {
  const w = await boot($, on, { store: { ask: 'on' }, answer: 'NORMAL SAME', ctx: 250_000, history: ['Finish the login page validation messages'] })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await say($, 'Now make the error text red under each field')
  await ui.press({ key: await keyOf(ui, 'fresh') } as never)
  for (let i = 0; i < 50 && !w.submitted.includes('Now make the error text red under each field'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  await ui.unmount()
})

test('ask first, new task: Shorten compacts with the short summary', async ($, on) => {
  const w = await boot($, on, { store: { ask: 'on' }, answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await say($, 'Now write a CSV export for the reports screen')
  await ui.press({ key: await keyOf(ui, 'fresh') } as never)
  for (let i = 0; i < 50 && !w.submitted.includes('Now write a CSV export for the reports screen'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  expect(w.compactFocus).toContain('new, unrelated task')
  await ui.unmount()
})

test('settings sizes: a new-task fresh start set to Never stays in the chat', async ($, on) => {
  const w = await boot($, on, { store: { freshAt: 0 }, answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  const r = await say($, 'Now write a CSV export for the reports screen')
  await w.clock!.advance(1000)
  expect(r).not.toMatchObject({ drop: expect.anything() })
  expect(w.commands).not.toContain('clear')
})

test('settings: search helpers keep their model and stuck turns stay put when those are off', async ($, on) => {
  await boot($, on, { store: { helpers: 'off', stepup: 'off' }, answer: 'NORMAL', tool: { result: 'fail', text: 'Error: date parser broke on leap years', isError: true } })
  expect(((await $.agent.spawn({ description: 'd', prompt: 'x', subagentType: 'Explore' } as never)) as { model: string }).model).toBe('x')
  await say($, 'Make the failing date parser tests pass please')
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  expect(await step($)).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
})

test('graphify: skipped in a folder that is not a repository and has no map', async ($, on) => {
  const w = await boot($, on, { hasGraph: false, isRepo: false })
  await w.clock!.advance(10)
  expect(w.graphRuns).toEqual([])
})

test('graphify: in a repository graphify-out/ goes in the local git ignore list', async ($, on) => {
  const exclude = 'C:\\xampp\\htdocs\\Demo\\.git\\info\\exclude' // the engine hands paths over in the system's own form
  const w = await boot($, on, { hasGraph: false, files: { [exclude]: '# local ignores\n' } })
  await w.clock!.advance(10)
  expect(w.graphRuns).toEqual(['graphify update . @ C:/xampp/htdocs/Demo'])
  expect(w.files[exclude]).toBe('# local ignores\ngraphify-out/\n')
})

test('update notice: a newer version on GitHub shows Update, which runs the plugin update; same version shows nothing', async ($, on) => {
  const w = await boot($, on, { store: {}, remote: '0.15.0' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  expect(await ui.find({ type: 'Text', text: /Autopilot 0\.15\.0 is out/ } as never)).toBeDefined()
  await ui.press({ key: await keyOf(ui, 'do-update') } as never)
  expect(w.graphRuns.some(r => r.startsWith('claude plugin update autopilot@autopilot'))).toBe(true)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'do-update') } as never)).toBeUndefined()
  await ui.unmount()
})

test('update notice: What\'s new lists the changelog since this version; a copy pinned to an old release is unpinned by Update', async ($, on) => {
  const settings = '{\n  "extraKnownMarketplaces": {\n    "autopilot": {\n      "source": {\n        "source": "github",\n        "repo": "ImLiquify/claude-autopilot",\n        "ref": "v0.14.0"\n      }\n    }\n  }\n}'
  const w = await boot($, on, { store: {}, remote: '0.15.0', changelog: '# Changelog\n\n## 0.15.0\n- Shows what changed\n\n## 0.14.1\n- Already installed\n', files: { '*/.claude/settings.json': settings } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  expect(await ui.find({ type: 'Text', text: /Shows what changed/ } as never)).toBeUndefined()
  await ui.press({ key: await keyOf(ui, 'whats-new') } as never)
  expect(await ui.find({ type: 'Text', text: /Shows what changed/ } as never)).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Already installed/ } as never)).toBeUndefined()
  await ui.press({ key: await keyOf(ui, 'do-update') } as never)
  const written = Object.entries(w.files).find(([k]) => !k.startsWith('*') && k.replace(/\\/g, '/').endsWith('.claude/settings.json'))?.[1] ?? ''
  expect(written).not.toContain('"ref"')
  expect(JSON.parse(written).extraKnownMarketplaces.autopilot.source).toEqual({ source: 'github', repo: 'ImLiquify/claude-autopilot' })
  expect(w.graphRuns.some(r => r.startsWith('claude plugin marketplace add ImLiquify/claude-autopilot'))).toBe(true)
  expect(w.graphRuns.some(r => r.startsWith('claude plugin update autopilot@autopilot'))).toBe(true)
  await ui.unmount()
})

test('plugins only when asked: other plugins\' skills are listed by name, start-up texts are cut, and the setting turns it off', async ($, on) => {
  on('prompt.attachment', (_$, e) => ({ text: (e as { text: string }).text }) as never)
  const w = await boot($, on)
  const listing = '- graphify: Use for any codebase question\n- agent-skills:build: Implement tasks incrementally\n- agent-skills:spec: Write a spec\n  more about spec\n- anthropic-skills:docs: Docs are the default\n- productivity:start'
  const r = await $.prompt.attachment({ type: 'skill_listing', text: listing, origin: { kind: 'engine' } } as never) as { text: string }
  expect(r.text).toContain('- graphify: Use for any codebase question')
  expect(r.text).toContain('- anthropic-skills:docs: Docs are the default')
  expect(r.text).toContain('- agent-skills: build, spec')
  expect(r.text).toContain('- productivity: start')
  expect(r.text).not.toContain('Implement tasks')
  expect(r.text).not.toContain('more about spec')
  const start = 'The user started this session without a folder.\n<EXTREMELY_IMPORTANT>\nYou have superpowers.\nlong text\n</EXTREMELY_IMPORTANT>'
  expect(await $.prompt.attachment({ type: 'hook_additional_context', text: start, origin: { kind: 'hook', event: 'SessionStart' } } as never)).toEqual({ text: 'The user started this session without a folder.' })
  expect(await $.prompt.attachment({ type: 'hook_success', text: 'PONYTAIL MODE ACTIVE — level: full\n\n# Ponytail\nrules\n\n## Levels\n\n| Level | Behavior |\n|-------|----------|\n| **full** | Default. |', origin: { kind: 'hook', event: 'SessionStart' } } as never)).toEqual({ text: null })
  w.store!.onDemand = 'off'
  expect(await $.prompt.attachment({ type: 'skill_listing', text: listing, origin: { kind: 'engine' } } as never)).toEqual({ text: listing })
})

test('no update notice when GitHub has the same version or updates are turned off', async ($, on) => {
  const w = await boot($, on, { store: { updates: 'off' }, remote: '0.15.0' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'do-update') } as never)).toBeUndefined()
  await ui.unmount()
})

test('past 150k even "yes" moves, with no Haiku call', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL SAME', ctx: 400_000, history: ['Finish the login page validation messages'] })
  const before = w.classified
  const r = await say($, 'yes')
  expect(r).toMatchObject({ drop: expect.stringContaining('passed 150k') })
  expect(w.classified).toBe(before)
  for (let i = 0; i < 50 && !w.commands.includes('compact'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
})

test('/why shows the pick for the last message; near a limit one warning is recorded for the window', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS MEDIUM', five: 85 })
  await say($, 'Rewrite the about section so it sounds more professional')
  for (let i = 0; i < 20; i++) await w.clock!.advance(10)
  const r = await $.command.run({ command: 'why', args: '' } as never)
  expect((r as { text: string }).text).toContain('"Rewrite the about section so it sounds more professional" → Opus · medium')
  expect(typeof w.store!['warned-five']).toBe('string')
})

test('no limit warning when it is turned off in settings', async ($, on) => {
  const w = await boot($, on, { store: { warn: 'off' }, five: 85 })
  for (let i = 0; i < 20; i++) await w.clock!.advance(10)
  expect(w.store!['warned-five']).toBeUndefined()
})

test('add-ons: graphify is offered once at first run and installed only on a press; Ponytail is never installed; Settings shows why each model was picked', async ($, on) => {
  const w = await boot($, on, { store: {}, hasGraph: false }) // graphify is not in ~/.local/bin
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  expect((await ui.find({ type: 'Button', key: await keyOf(ui, 'addons-yes') } as never))?.props.label).toBe('Install graphify')
  expect(w.graphRuns.some(r => r.includes('graphifyy'))).toBe(false)
  await ui.press({ key: await keyOf(ui, 'addons-yes') } as never)
  expect(w.graphRuns.some(r => r.startsWith('uv tool install graphifyy'))).toBe(true)
  expect(w.graphRuns.some(r => r.includes('ponytail'))).toBe(false)
  expect(w.writes.some(p => /CLAUDE\.md$/.test(p))).toBe(false) // the rule goes in the system prompt, not the person's file
  expect(w.store!.addonsSeen).toBe(true)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'addons-yes') } as never)).toBeUndefined()
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await ui.press({ key: await keyOf(ui, 'why-b') } as never)
  expect(await ui.find({ type: 'Text', text: /No model picks logged/ } as never)).toBeDefined()
  await ui.unmount()
})

const compose = async ($: Engine, _on: On) => {
  return ((await $.prompt.compose({ model: 'claude-opus-5-5', promptModel: 'claude-opus-5-5', surfaces: [], tools: [], outputStyle: null, traits: [] } as never)) as { sections: { id: string; text: string; scope: string }[] }).sections
}

test('every chat gets the Lean code rule after the engine\'s prompt; the map rule only where a map exists', async ($, on) => {
  await boot($, on, { hasGraph: true })
  const s = await compose($, on)
  expect(s.map(x => x.id)).toEqual(['intro', 'autopilot:lean', 'autopilot:graph'])
  expect(s[1]!.scope).toBe('session')
  expect(s[1]!.text).toContain('Writing, advice, design and explanations')
})

test('no rules when Lean code is off and there is no map', async ($, on) => {
  await boot($, on, { store: { lean: 'off' }, hasGraph: false })
  expect((await compose($, on)).map(x => x.id)).toEqual(['intro'])
})

test('no map rule when CLAUDE.md already has one', async ($, on) => {
  const w = await boot($, on, { hasGraph: true, files: { ['*/.claude/CLAUDE.md']: '## graphify\nrules' } })
  expect((await compose($, on)).map(x => x.id)).toEqual(['intro', 'autopilot:lean'])
  void w
})

const endTurn = async ($: Engine, w: { clock?: { advance: (ms: number) => Promise<unknown> } }) => {
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false } as never)
  for (let i = 0; i < 150; i++) await w.clock!.advance(10)
}

test('a long chat is shortened when the turn ends, with nothing re-sent; a chat that stays big is not shortened again', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL SAME', ctx: 200_000 })
  await endTurn($, w)
  expect(w.commands).toEqual(['compact'])
  expect(w.compactFocus).toContain('Keep everything')
  expect(w.compactFocus).toContain('run, built and tested')
  expect(w.submitted).toEqual([])
  w.ctx = 200_000 // the summary did not help
  await endTurn($, w)
  await endTurn($, w)
  expect(w.commands).toEqual(['compact'])
})

test('a desktop chat that starts at 80k shortens only once the chat itself passes 100k: earlier costs more than it saves', async ($, on) => {
  const w = await boot($, on, { store: { base: 80_000, longAt: 100_000 }, answer: 'NORMAL SAME', ctx: 115_000 })
  await endTurn($, w)
  expect(w.commands).toEqual([]) // 35k of chat
  w.ctx = 130_000
  await endTurn($, w)
  expect(w.commands).toEqual([]) // 50k of chat: a ~30k summary would save too little
  w.ctx = 185_000
  await endTurn($, w)
  expect(w.commands).toEqual(['compact']) // 105k of chat
})

test('no end-of-turn shorten in a short chat, with "ask first" on, or when the turn was stopped', async ($, on) => {
  const w = await boot($, on, { store: { ask: 'on' }, answer: 'NORMAL SAME', ctx: 200_000 })
  await endTurn($, w)
  w.store!.ask = 'off'
  w.ctx = 100_000
  await endTurn($, w)
  w.ctx = 200_000
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: '', durationMs: 1, isAborted: true } as never)
  for (let i = 0; i < 150; i++) await w.clock!.advance(10)
  expect(w.commands).toEqual([])
})

test('between turns the mascot looks around, plays an activity, and sleeps after 15 minutes, in the full card and minimized', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const chip = async () => String(((await ui.findAll({ type: 'Svg' } as never)) as { props: { source: string; alt?: string } }[]).find(x => !['On', 'Off', ''].includes(x.props.alt ?? '-'))?.props.source)
  await w.clock!.advance(5_000)
  expect(await chip()).toContain('class="look"')
  for (let i = 0; i < 7; i++) await w.clock!.advance(5_000)
  expect(await chip()).toMatch(/class="(gtr|pad|rope|jug)0"/)
  for (let i = 0; i < 180; i++) await w.clock!.advance(5_000)
  expect(await chip()).toContain('class="t2 z z1"')
  await ui.press({ key: await keyOf(ui, 'mini') } as never)
  expect(await chip()).toContain('class="t2 z z1"')
  await ui.unmount()
})

test('minimize: Minimize leaves the crab and ring with an Expand button, remembered; Expand brings the full card back', async ($, on) => {
  const store: Record<string, unknown> = {}
  const w = await boot($, on, { store })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'expand') } as never)).toBeUndefined()
  await ui.press({ key: await keyOf(ui, 'mini') } as never)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'expand') } as never)).toBeDefined()
  expect(await ui.find({ key: await keyOf(ui, 'power') } as never)).toBeUndefined()
  expect(store.mini).toBe(true)
  await ui.press({ key: await keyOf(ui, 'expand') } as never)
  expect(await ui.find({ key: await keyOf(ui, 'power') } as never)).toBeDefined()
  expect(store.mini).toBe(false)
  await ui.unmount()
})

test('Clean: scan shows findings, turn off runs only on a press, and delete asks first', async ($, on) => {
  const scan = { items: [
    { id: 'skill:shadcn', kind: 'skill', name: 'shadcn', reason: 'not used in 30 days', tokens: 125, pick: true },
    { id: 'plugin:old@mkt', kind: 'plugin', name: 'old', reason: 'not used in 30 days', tokens: 300, pick: true },
    { id: 'skill:impeccable', kind: 'skill', name: 'impeccable', reason: 'duplicate', tokens: 151, pick: false },
  ], notes: ['x runs on every chat'], names: ['shadcn'], claudeMd: '# rules' }
  const w = await boot($, on, { store: {}, cleanOut: { scan } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await ui.press({ key: await keyOf(ui, 'clean-b') } as never)
  expect(w.cleanRuns).toEqual(['scan lean']) // plugins are listed by name only, so the scan counts names, not descriptions
  expect((await ui.find({ type: 'Button', key: await keyOf(ui, 'off') } as never))?.props.label).toBe('Turn off 2') // the duplicate still in use is not ticked
  await ui.press({ key: await keyOf(ui, 'off') } as never)
  expect(w.cleanRuns[1]).toBe('off ["skill:shadcn","plugin:old@mkt"]')
  expect(w.cleanRuns.some(r => r.startsWith('claude'))).toBe(false) // nothing deleted yet
  await ui.press({ key: await keyOf(ui, 'del') } as never)
  expect(w.cleanRuns.slice(2)).toEqual(['claude plugin uninstall old@mkt', 'delete ["skill:shadcn","plugin:old@mkt"]'])
})

test('Clean: Keep turned off deletes nothing; /clean restore runs the undo', async ($, on) => {
  const w = await boot($, on, { store: {}, cleanOut: { scan: { items: [{ id: 'skill:a', kind: 'skill', name: 'a', reason: 'r', tokens: 1, pick: true }], notes: [], names: [], claudeMd: '' }, restore: { restored: 1 } } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await ui.press({ key: await keyOf(ui, 'clean-b') } as never)
  await ui.press({ key: await keyOf(ui, 'off') } as never)
  await ui.press({ key: await keyOf(ui, 'keep') } as never)
  expect(w.cleanRuns).toEqual(['scan lean', 'off ["skill:a"]'])
  const r = await $.command.run({ command: 'clean', args: 'restore' } as never)
  expect(String((r as { text?: string }).text)).toContain('Turned back on: 1')
})

test('Clean: the full check shows this month\'s chats, suggests changes, and Fix with Claude hands them to the chat', async ($, on) => {
  const scan = { items: [], notes: ['The memory index M is about 3k tokens.'], names: [], claudeMd: '', stats: { chats: 10, start: 82_315, long: 6 } }
  const w = await boot($, on, { store: { longAt: 150_000 }, cleanOut: { scan } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await ui.press({ key: await keyOf(ui, 'clean-b') } as never)
  expect(await ui.find({ type: 'Text', text: /about 82k tokens, and 6 went past 150k/ } as never)).toBeDefined()
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'off') } as never)).toBeFalsy() // nothing to turn off
  await ui.press({ key: await keyOf(ui, 'fix') } as never)
  for (let i = 0; i < 20 && !w.submitted.length; i++) await w.clock!.advance(10)
  const sent = w.submitted.at(-1) ?? ''
  expect(sent).toContain('wait for my yes before changing anything')
  expect(sent).toContain('- The memory index M is about 3k tokens.')
  expect(sent).toContain('Set "Shorten a chat when it gets long" to Sooner') // 6 of 10 chats went long and shortening is set to Later
})

// ---------- Hand-off: long jobs go to a helper with its own small chat
const handUse = { input_tokens: 2000, output_tokens: 8000, cache_read_input_tokens: 600_000, cache_creation_input_tokens: 60_000 }
const helperRun = async ($: Engine, type: string, steps: number, usage: object) => {
  await $.agent.spawn({ description: 'd', prompt: 'x', subagentType: type } as never)
  for (let i = 0; i < steps; i++) for await (const _ of $.turn.step({ turnId: 'h1', index: i, model: 'claude-sonnet-5-5', effort: 'medium', messageCount: 1, agentId: 'a1' } as never)) { /* drain */ }
  await $.turn.complete({ turnId: 'h1', agentId: 'a1', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false, usage: { ...usage, model: 'claude-sonnet-5-5' } } as never)
}

test('hand-off is off by default: a long job stays in the chat until Settings turns it on', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH WORKER', ctx: 140_000 })
  await say($, 'Rename every component file in src to kebab-case and fix all the imports')
  expect(w.submitted.at(-1) ?? '').not.toContain(L.HAND_MARK)
})

test('hand-off: a long job in a big chat gets the helper note; a normal message, a small Opus-helper job and a message with files do not', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH WORKER', ctx: 140_000, store: { hand: 'on' } })
  for (let i = 0; i < 20 && w.agents.length < 5; i++) await w.clock!.advance(10)
  expect(w.agents).toEqual(['builder', 'tester', 'reviewer', 'worker', 'expert'])
  await say($, 'Rename every component file in src to kebab-case and fix all the imports')
  expect(w.submitted.at(-1)).toContain('Spawn autopilot:worker')
  expect(w.submitted.at(-1)).toContain('Rename every component file')
  w.answer = 'OPUS MEDIUM SOLO'
  await say($, 'What do you think of the naming in this module, is it clear enough?')
  expect(w.submitted.at(-1)).not.toContain(L.HAND_MARK)
  w.answer = 'OPUS HIGH EXPERT'
  await say($, 'Audit the whole billing project for security problems and report')
  expect(w.submitted.at(-1)).toContain('Spawn autopilot:expert')
  await $.prompt.submit({ text: 'Compile all of these into one report', origin: { kind: 'composer' }, wait: false, attachments: [{ kind: 'image' }] } as never)
  expect(w.submitted.at(-1)).not.toContain(L.HAND_MARK)
})

test('hand-off: a small chat hands off to the cheaper worker only, and the setting turns it off', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH EXPERT', ctx: 50_000, store: { hand: 'on' } })
  await say($, 'Audit the whole billing project for security problems and report')
  expect(w.submitted.at(-1)).not.toContain(L.HAND_MARK) // same model, small chat: nothing to save
  w.answer = 'OPUS HIGH WORKER'
  await say($, 'Build a complete snake game with menus, levels and a high score table')
  expect(w.submitted.at(-1)).toContain('Spawn autopilot:worker')
  w.store!.hand = 'off'
  await say($, 'Build a complete tetris game with menus, levels and a high score table')
  expect(w.submitted.at(-1)).not.toContain(L.HAND_MARK)
})

test('hand-off: each helper is measured against doing the work in the chat, and five losing ones pause hand-offs', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH WORKER', ctx: 140_000, store: { hand: 'on' } })
  await say($, 'Rename every component file in src to kebab-case and fix all the imports')
  await step($)
  await helperRun($, 'autopilot:worker', 30, handUse)
  const t = w.store!.handTally as L.HandTally
  expect(t.n).toBe(1)
  expect(t.saved).toBeGreaterThan(1) // 30 steps not re-reading a 140k Opus chat, at Sonnet prices
  expect(t.paused).toBe(false)
  // Five one-step jobs: the helper's start-up is never paid back.
  for (let i = 0; i < 5; i++) await helperRun($, 'autopilot:worker', 1, { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 10_000 })
  expect((w.store!.handTally as L.HandTally).paused).toBe(true)
  await say($, 'Convert every page in the docs folder from HTML to Markdown')
  expect(w.submitted.at(-1)).not.toContain(L.HAND_MARK)
})

test('/delegate hands the job to the chat with the helper note, once', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH WORKER', ctx: 140_000, store: { hand: 'on' } })
  const r = await $.command.run({ command: 'delegate', args: 'sort the downloads folder by file type' } as never)
  expect((r as { text?: string }).text).toBe('Handing off: sort the downloads folder by file type')
  await w.clock!.advance(400)
  const sent = w.submitted.at(-1)!
  expect(sent).toContain('sort the downloads folder by file type')
  expect(sent.split(L.HAND_MARK).length).toBe(2)
})

test('shortening keeps the files the user gave', async ($, on) => {
  const w = await boot($, on, { ctx: 400_000 })
  await say($, 'Now write a CSV export for the reports screen')
  for (let i = 0; i < 50 && !w.compactFocus; i++) await w.clock!.advance(10)
  expect(w.compactFocus).toContain('every file, image or document the user gave or named')
})

test('a bare "yes, go ahead" keeps the last pick without asking the check again', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH' })
  await say($, 'Plan the billing rewrite')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
  const asked = w.classified
  w.answer = 'SONNET LOW'
  await say($, 'yes, go ahead')
  expect(w.classified).toBe(asked)
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

// ---------- Every corner: commands, the Clean error text, the lock size, the handoff note's limits, the lifetime count
const cmd = async ($: Engine, command: string, args = '') => String(((await $.command.run({ command, args, origin: { kind: 'composer' } } as never)) as { text?: string }).text ?? '')

test('/route: a wrong word shows the mode; opus and sonnet pin the model with no check; auto checks again', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM' })
  expect(await cmd($, 'route', 'fast')).toContain('Routing is "auto"')
  expect(await cmd($, 'route', 'OPUS')).toBe('Autopilot routing: opus.')
  await say($, 'Add a dark mode toggle to the settings page please')
  expect((await step($, 'max')).model).toBe('claude-opus-5-5')
  expect(w.classified).toBe(0)
  await cmd($, 'route', 'sonnet')
  await say($, 'Write tests for every endpoint in the users module please')
  expect((await step($, 'max')).model).toBe('claude-sonnet-5-5')
  expect(w.classified).toBe(0)
  expect(w.store!.mode).toBe('sonnet') // kept for every chat
  await cmd($, 'route', 'auto')
  await say($, 'Write tests for every endpoint in the orders module please')
  expect(w.classified).toBe(1)
  expect(await cmd($, 'route', '')).toContain('Routing is "auto"')
})

test('/fresh: no word shows the state; off sets the new-task size to Never, on puts the default back', async ($, on) => {
  const w = await boot($, on)
  expect(await cmd($, 'fresh')).toContain('Shortening on a new task is on')
  expect(await cmd($, 'fresh', 'off')).toContain('Off')
  expect(w.store!.freshAt).toBe(0)
  expect(await cmd($, 'fresh')).toContain('is off')
  expect(await cmd($, 'fresh', 'on')).toContain('60k')
  expect(w.store!.freshAt).toBe(60_000)
})

test('/why with the routing log off says how to turn it on; /delegate and /team with no job ask for one and send nothing', async ($, on) => {
  const w = await boot($, on, { store: { log: 'off' } })
  expect(await cmd($, 'why')).toContain('The routing log is off')
  expect(await cmd($, 'delegate', '  ')).toContain('Give the helper a job')
  expect(await cmd($, 'team')).toContain('Give the team a goal')
  await w.clock!.advance(1000)
  expect(w.submitted).toEqual([])
})

test('/team and /delegate send the job to the chat once, after the command returns', async ($, on) => {
  const w = await boot($, on)
  expect(await cmd($, 'team', 'add a CSV export')).toBe('Coding team started on: add a CSV export')
  await w.clock!.advance(1000)
  expect(w.submitted.length).toBe(1)
  expect(w.submitted[0]).toContain('add a CSV export')
})

test('Clean: a failed scan shows why, and names node only when node is missing', async ($, on) => {
  const w = await boot($, on, { store: {}, cleanFail: 'Cannot create a string longer than 0x1fffffe8 characters' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await ui.press({ key: await keyOf(ui, 'clean-b') } as never)
  const msg = (await ui.find({ type: 'Text', text: /The scan did not run/ } as never))?.text ?? ''
  expect(msg).toContain('The scan did not run: Cannot create a string')
  expect(msg).not.toContain('node')
  w.cleanFail = 'spawn node ENOENT'
  await ui.press({ key: await keyOf(ui, 'ok') } as never)
  await ui.press({ key: await keyOf(ui, 'clean-b') } as never)
  expect((await ui.find({ type: 'Text', text: /The scan did not run/ } as never))?.text).toContain('It needs node on your PATH')
})

test('/clean restore reports a failed undo', async ($, on) => {
  await boot($, on, { store: {}, cleanFail: 'settings.json could not be read' })
  expect(await cmd($, 'clean', 'restore')).toBe('Restore failed: settings.json could not be read')
})

test('lock size: set to Long, 60k of chat on Opus still moves down for a lighter new task', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH', store: { lockAt: 100_000, freshAt: 0 } })
  await say($, 'Plan the move of the billing service to the new queue')
  expect((await step($, 'max')).model).toBe('claude-opus-5-5')
  w.ctx = 105_000 // 60k of chat above the usual 45k start
  w.answer = 'SONNET MEDIUM NEW'
  await say($, 'Now rename the README headings to sentence case')
  expect((await step($, 'max')).model).toBe('claude-sonnet-5-5')
})

test('lock size: Short (the default), the same 60k of Opus chat stays on Opus', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH', store: { freshAt: 0 } })
  await say($, 'Plan the move of the billing service to the new queue')
  await step($, 'max')
  w.ctx = 105_000 // 60k of chat above the usual 45k start
  w.answer = 'SONNET MEDIUM NEW'
  await say($, 'Now rename the README headings to sentence case')
  expect((await step($, 'max')).model).toBe('claude-opus-5-5')
})

test('handoff note: newest messages first past the cap, a lone huge message is cut not dropped, summaries are not "typed"', async ($, on) => {
  const big = (c: string) => c.repeat(5000)
  const history = ['This session is being continued from a previous conversation. Summary here.', 'first ask ' + big('a'), 'second ask ' + big('b'), 'third ask ' + big('c')]
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history, store: { shortenHow: 1 } })
  await say($, 'Now write a CSV export for the reports screen')
  for (let i = 0; i < 50 && !w.submitted.includes('Now write a CSV export for the reports screen'); i++) await w.clock!.advance(10)
  const note = w.appended.join('')
  expect(note).not.toContain('Summary here')
  expect(note).toContain('second ask')
  expect(note).toContain('third ask')
  expect(note).not.toContain('first ask')
  expect(note).toContain('the first 1 left out for length')
})

test('handoff note: one message longer than the cap keeps its start', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['huge paste ' + 'x'.repeat(20_000)], store: { shortenHow: 1 } })
  await say($, 'Now write a CSV export for the reports screen')
  for (let i = 0; i < 50 && !w.submitted.includes('Now write a CSV export for the reports screen'); i++) await w.clock!.advance(10)
  const note = w.appended.join('')
  expect(note).toContain('huge paste')
  expect(note).toContain('(cut for length)')
})

test('Compact + Clear off (the default): a new task in a long chat is compacted, never cleared', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  await say($, 'Now write a CSV export for the reports screen')
  for (let i = 0; i < 50 && !w.submitted.includes('Now write a CSV export for the reports screen'); i++) await w.clock!.advance(10)
  expect(w.commands).toEqual(['compact'])
  expect(w.handoffModel).toBeUndefined()
})

test('Compact + Clear: a message with an image is never cleared away', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page'], store: { shortenHow: 1 } })
  await $.prompt.submit({ text: 'Make the reports screen look like this', origin: { kind: 'composer' }, wait: false, attachments: [{ type: 'image', mediaType: 'image/png' }] } as never)
  await w.clock!.advance(500)
  expect(w.commands).not.toContain('clear')
})

test('lifetime tokens: a number is shown; empty or failed output keeps the old figure', async ($, on) => {
  const w = await boot($, on, { life: '15308487082' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false, usage: { ...U, model: 'claude-sonnet-5-5' } } as never)
  await w.clock!.advance(100)
  expect(JSON.stringify(await ui.drawn())).toContain('15.3B')
  w.life = ''
  await $.turn.complete({ turnId: 't2', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false, usage: { ...U, model: 'claude-sonnet-5-5' } } as never)
  await w.clock!.advance(100)
  expect(JSON.stringify(await ui.drawn())).toContain('15.3B')
})

// ---------- Random runs: many chats with random settings, sizes, check answers and messages. Whatever happens, the rules hold:
// main replies run on Sonnet or Opus (never Haiku or anything else), effort is a real level within Max effort, nothing throws,
// and /clear only ever runs with Compact + Clear on.
const fuzzRng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
for (let chat = 0; chat < 200; chat++) {
  test(`random chat ${chat}: 30 random messages keep every routing and shortening rule`, async ($, on) => {
    const R = fuzzRng(7000 + chat)
    const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(R() * xs.length)]!
    const store: Record<string, unknown> = {
      longAt: pick([0, 70_000, 100_000, 150_000, 'junk', undefined]), freshAt: pick([0, 40_000, 60_000, 100_000, -5, undefined]),
      lockAt: pick([30_000, 60_000, 100_000, null]), shortenHow: pick([0, 1, 1, 7, undefined]), maxEffort: pick(['low', 'medium', 'high', 'xhigh', undefined, 'max']),
      base: 45_000,
    }
    for (const k of ['lean', 'onDemand', 'ask', 'stepup', 'helpers', 'hand', 'graph', 'log', 'trim']) if (R() < 0.5) store[k] = pick(['on', 'off'])
    const w = await boot($, on, { store, ctx: 1000, history: ['Build the login page'], noClear: R() < 0.3 })
    const clearAllowed = store.shortenHow === 1
    const texts = ['fix the bug in auth.ts', 'yes', 'ok do it', '+opus refactor the queue', '+sonnet tidy the css', '+extra design the sync protocol', '+high check this', '!opus x',
      'Now write a CSV export for the reports screen', 'Plan the database migration', '', '   ', '<system-reminder>note</system-reminder>add tests', '@notes.md summarize this', 'C:\\Users\\a.png what is this',
      'x'.repeat(5000), '日本語のテキスト 😀', 'Review C:/repo/src/a.ts and explain', '/compact', '<task-notification>done</task-notification>']
    const answers = ['OPUS HIGH', 'SONNET LOW', 'SONNET MEDIUM NEW', 'OPUS XHIGH WORKER', 'HAIKU', 'HARD', 'HEAVY NEW', 'TRIVIAL', '', 'nonsense', 'OPUS MAX', 'SONNET MEDIUM SAME EXPERT']
    for (let i = 0; i < 30; i++) {
      w.answer = pick(answers)
      w.ctx = pick([1000, 20_000, 45_000, 80_000, 120_000, 160_000, 260_000])
      const sizeAtSay = w.ctx
      const before = w.commands.length
      if (R() < 0.1) await $.command.run({ command: pick(['route', 'fresh', 'why']), args: pick(['', 'auto', 'opus', 'sonnet', 'off', 'on', 'bogus']), origin: { kind: 'composer' } } as never)
      const text = pick(texts)
      await say($, text, pick(['composer', 'composer', 'composer', 'unknown', 'notification']))
      await w.clock!.advance(pick([0, 50, 500, 4000]))
      const seen = await step($, pick(['low', 'medium', 'high', 'xhigh', 'max']), pick(['claude-opus-5-5', 'claude-sonnet-5-5']))
      expect([L.MODELS.opus, L.MODELS.sonnet]).toContain(seen.model)
      expect(L.EFFORTS as readonly unknown[]).toContain(seen.effort)
      const cap = L.EFFORTS.indexOf(store.maxEffort as never)
      if (cap >= 0) expect(L.EFFORTS.indexOf(seen.effort as never) <= cap).toBe(true)
      if (R() < 0.3) await $.turn.complete({ turnId: `t${i}`, reason: pick(['answer', 'aborted']), answer: 'done', durationMs: 1, isAborted: R() < 0.2, usage: { ...U, model: seen.model } } as never)
      if (!clearAllowed) expect(w.commands).not.toContain('clear')
      // Everything this message (and the end of its turn) set off has run: it shortened the chat once at most, compact OR clear,
      // and only a chat that was really big (over the smallest size any setting allows: 30k past the 45k start).
      await w.clock!.advance(1500)
      const did = w.commands.slice(before)
      expect(did.length).toBeLessThanOrEqual(1)
      if (did.length) expect(sizeAtSay - 45_000).toBeGreaterThan(30_000)
      if (did.includes('clear')) { expect(clearAllowed).toBe(true); expect(/\bNEW\b/i.test(w.answer)).toBe(true); expect(sizeAtSay - 45_000).toBeGreaterThan(40_000) }
    }
    await w.clock!.advance(5000)
    if (!clearAllowed) expect(w.commands).not.toContain('clear')
    expect(w.commands.every(c => c === 'compact' || c === 'clear')).toBe(true)
  })
}

test('a message starting with "/" in a long chat is never held for shortening (the app would not take it back), and runs as typed', async ($, on) => {
  const w = await boot($, on, { answer: 'NORMAL NEW', ctx: 200_000, history: ['Finish the login page'], store: { shortenHow: 1 } })
  await say($, '/usr/local/bin is missing from PATH, fix the install script')
  await w.clock!.advance(500)
  expect(w.commands).toEqual([])
  expect(w.submitted).toEqual(['/usr/local/bin is missing from PATH, fix the install script'])
})

// ---------- Compact only / Compact + Clear: one shortening per need, compact OR clear, and only when a size setting calls for it.
// Every combination of the two settings, the two sizes, chat size and task kind (1,152 chats): the result must be exactly the rule.
{
  const sizes = [10_000, 40_000, 41_000, 60_000, 70_000, 99_000, 100_000, 150_000, 250_000] // chat above the 45k start, edges included
  for (const how of [0, 1]) for (const longAt of [0, 70_000, 100_000, 150_000]) for (const freshAt of [0, 40_000, 60_000, 100_000])
    for (const chat of sizes) for (const isNew of [true, false]) for (const noClear of [false, true]) {
      const fresh = freshAt > 0 && chat > freshAt && isNew
      const long = longAt > 0 && chat >= longAt
      const want = fresh ? (how === 1 && !noClear ? 'clear' : 'compact') : long ? 'compact' : 'nothing'
      test(`${how ? 'Compact + Clear' : 'Compact only'}, long ${longAt / 1000}k, new task ${freshAt / 1000}k, chat ${chat / 1000}k, ${isNew ? 'new' : 'same'} task${noClear ? ', clear refused' : ''}: ${want}`, async ($, on) => {
        const text = 'Now write a CSV export for the reports screen'
        const w = await boot($, on, { answer: `SONNET MEDIUM ${isNew ? 'NEW' : 'SAME'}`, ctx: 45_000 + chat, history: ['Finish the login page validation messages'], noClear, store: { shortenHow: how, longAt, freshAt, base: 45_000 } })
        await say($, text)
        for (let i = 0; i < 40 && !w.submitted.includes(text); i++) await w.clock!.advance(50)
        await w.clock!.advance(2000)
        expect(w.commands).toEqual(want === 'nothing' ? [] : [want])
        expect(w.submitted).toEqual([text]) // the message always arrives, once
        if (want === 'compact') expect(w.compactFocus).toContain(fresh ? 'new, unrelated task' : 'Keep everything needed')
        if (how === 0 || !fresh) expect(w.handoffModel).toBeUndefined() // no handoff note unless a clear was planned
      })
    }
}

test('Compact + Clear: the end of a turn and a waiting message never both shorten (the message clears, the end-of-turn compaction stands down)', async ($, on) => {
  const text = 'Now write a CSV export for the reports screen'
  const w = await boot($, on, { answer: 'SONNET MEDIUM NEW', ctx: 250_000, history: ['Finish the login page'], store: { shortenHow: 1, longAt: 100_000, base: 45_000 } })
  await say($, text) // held: cleared in 300 ms
  await $.turn.complete({ turnId: 't0', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false, usage: { ...U, model: 'claude-sonnet-5-5' } } as never) // plans a compaction in 1 s
  await w.clock!.advance(3000)
  expect(w.commands).toEqual(['clear'])
  expect(w.submitted).toEqual([text])
})

test('Compact only: the end of a turn and a waiting message never both compact', async ($, on) => {
  const text = 'Keep going on the login page and add the error states'
  const w = await boot($, on, { answer: 'SONNET MEDIUM SAME', ctx: 250_000, history: ['Finish the login page'], store: { longAt: 100_000, base: 45_000 } })
  await say($, text)
  await $.turn.complete({ turnId: 't0', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false, usage: { ...U, model: 'claude-sonnet-5-5' } } as never)
  await w.clock!.advance(3000)
  expect(w.commands).toEqual(['compact'])
  expect(w.submitted).toEqual([text])
})

test('a /compact typed while a message waits counts: the message goes on without a second shortening', async ($, on) => {
  const text = 'Now write a CSV export for the reports screen'
  const w = await boot($, on, { answer: 'SONNET MEDIUM NEW', ctx: 250_000, history: ['Finish the login page'], store: { shortenHow: 1, longAt: 100_000, base: 45_000 } })
  await say($, text)
  await $.session.compact({ instructions: '', messages: [{ role: 'user', text: 'old chat', toolUses: [] }] } as never) // the person's own /compact lands first
  await w.clock!.advance(3000)
  expect(w.commands).toEqual(['compact'])
  expect(w.submitted).toEqual([text])
})

test('Compact + Clear: a long chat on the same task, turn after turn, is only ever compacted', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM SAME', ctx: 1000, history: ['Finish the login page'], store: { shortenHow: 1, longAt: 100_000, base: 45_000 } })
  for (let i = 0; i < 6; i++) {
    w.ctx += 60_000
    await say($, `Next part of the login page, step ${i}`)
    await w.clock!.advance(500)
    await step($)
    await $.turn.complete({ turnId: `t${i}`, reason: 'answer', answer: 'done', durationMs: 1, isAborted: false, usage: { ...U, model: 'claude-sonnet-5-5' } } as never)
    await w.clock!.advance(1500)
  }
  expect(w.commands.length).toBeGreaterThan(0)
  expect(w.commands.every(c => c === 'compact')).toBe(true)
})

test('Update that leaves the old version in place (a pin it cannot change) is not reported as installed: the notice stays', async ($, on) => {
  const w = await boot($, on, { store: {}, remote: '0.30.0', updateOut: '✔ autopilot is already at the latest version (0.14.1).' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  await ui.press({ key: await keyOf(ui, 'do-update') } as never)
  expect(w.graphRuns.some(r => r.startsWith('claude plugin update autopilot@autopilot'))).toBe(true)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'do-update') } as never)).toBeDefined()
  await ui.unmount()
})
