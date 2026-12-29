import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'
import * as L from './logic'
import { SECTIONS, TALL } from './panel'

const PLUGIN = 'autopilot'
const U = { input_tokens: 300, output_tokens: 2, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
const BAND = { component: 'AbovePrompt', props: { hasSurvey: false, isWorking: false, maxRows: 12, bodyColumns: 120, scroll: { offset: 0, bodyRows: 12 }, view: {} } as never } as const
const USAGE = (five: number) => `{"five_hour":{"utilization":${five},"resets_at":"2026-10-19T04:30:00+00:00"},"seven_day":{"utilization":74,"resets_at":"2026-10-22T06:00:00+00:00"}}`

type World = { firstRun?: boolean; chats?: object[]; chatCalls?: number; compared?: number; app?: string; appCalls?: number; compare?: string; many?: number; menu?: string; newest?: Record<string, string>; asked?: string[]; saved?: unknown; runs?: string[]; toasts?: string[]; registered?: string[]; kept?: Record<string, unknown>[]; answers?: Record<string, string>; focusOf?: (string | undefined)[]; filled?: string[]; turns?: number; seen?: { model: string; effort?: unknown }; tool: { result: string; text: string; isError: boolean }; ctx: number; answer: string; five: number; fetches: number; classified: number; check?: unknown; down?: boolean; history: string[]; writes: string[]; commands: string[]; appended: string[]; submitted: string[]; graphRuns: string[]; cleanRuns: string[]; cleanOut: Record<string, unknown>; agents: string[]; hasGraph?: boolean; isRepo?: boolean; remote?: string; changelog?: string; handoffModel?: string; compactFocus?: string; noClear?: boolean; cleanFail?: string; life?: string; updateOut?: string; noCli?: boolean; stuckUntilAdded?: boolean; store?: Record<string, unknown>; files: Record<string, string>; clock?: ReturnType<typeof mock.clock> }

async function boot($: Engine, on: On, w: Partial<World> = {}) {
  const world: World = { tool: { result: 'ok', text: 'ok', isError: false }, ctx: 1000, answer: 'NORMAL', five: 76, fetches: 0, classified: 0, history: [], writes: [], commands: [], appended: [], submitted: [], graphRuns: [], cleanRuns: [], cleanOut: {}, agents: [], hasGraph: true, files: {}, ...w }
  world.clock = mock.clock(on, { now: Date.parse('2026-10-19T02:00:00Z') })
  { // a store the test can change behind the mod's back, as another chat would
    const kv = (world.store ??= {})
    if (!w.firstRun) { kv.tourSeen ??= true; kv.seenVersion ??= '0.14.1' } // only the tests of the tour and What's new see them open by themselves
    if (!('longAt' in kv) && !('long' in kv)) kv.longAt = 150_000 // these tests were written around "Later"; the default (100k) is checked in logic.test
    on('store.get', (_$, e) => ({ value: kv[e.key] }) as never)
    on('store.delete', (_$, e) => (delete kv[(e as { key: string }).key], { value: undefined }) as never)
    on('store.set', (_$, e) => ((kv[e.key] = e.value), { value: undefined }) as never)
    on('store.keys', () => ({ value: Object.keys(kv) }) as never)
  }
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: world.ctx, window: 200000 }, rateLimits: [] } }) as never)
  on('session.authorize', () => ({ value: { handle: 'h', kind: 'bearer' } }) as never)
  on('http.fetch', (_$, e) => String((e as { url?: string }).url).includes('raw.githubusercontent') ? { value: { status: world.remote ? 200 : 404, ok: !!world.remote, headers: {}, text: !world.remote ? '' : String((e as { url?: string }).url).endsWith('CHANGELOG.md') ? world.changelog ?? '' : `{"version":"${world.remote}"}` } } as never : (world.fetches++, { value: world.down ? { status: 429, ok: false, headers: {}, text: '' } : { status: 200, ok: true, headers: {}, text: USAGE(world.five) } }) as never)
  on('mcp.call', (_$, e) => { // the Claude app's usage card; undefined: an app without it, such as the terminal
    if ((e as { tool?: string }).tool === 'list_sessions') { // the app's list of the other chats
      world.chatCalls = (world.chatCalls ?? 0) + 1
      if (world.chats === undefined) throw new Error('no such server')
      return { value: { content: [{ type: 'text', text: JSON.stringify(world.chats) }], isError: false } } as never
    }
    world.appCalls = (world.appCalls ?? 0) + 1
    if (world.app === undefined) throw new Error('no such server')
    return { value: { content: [{ type: 'text', text: world.app }], isError: false } } as never
  })
  on('command.register', (_$, e) => ((world.registered ??= []).push(e.name), { value: { command: e.name } }) as never)
  on('session.model', () => ({ value: world.menu ?? '' }) as never) // the version in the app's menu
  on('model.complete', (_$, e) => e.prompt === 'Reply with the word OK.' ? ((world.asked ??= []).push(e.model), { value: world.newest?.[e.model] ? { isAnswered: true, text: 'OK', usage: U, model: world.newest[e.model] } : { isAnswered: false, reason: 'api-error', status: 529 } }) as never
    : String(e.system).includes('handoff note')
    ? (world.handoffModel = e.model, { value: { isAnswered: true, text: 'TOPIC: Old login page\n## Done\n- built the login form', usage: U } }) as never
    : (world.classified++, (world.check = { model: e.model, maxTokens: e.maxTokens, effort: e.effort }), { value: { isAnswered: true, text: world.answer, usage: U } }) as never)
  on('ui.toast', (_$, e) => ((world.toasts ??= []).push(String((e as { text?: unknown }).text)), { value: undefined }) as never)
  on('session.end', (_$, e) => ({ sessionId: (e as { sessionId?: string }).sessionId ?? 'old-session' }) as never)
  on('tool.describe', (_$, e) => ({ description: e.description, ...(e.isDeferred && { isDeferred: true }) }) as never)
  on('agent.offer', () => ({ isOffered: true }) as never)
  if (world.saved) on('state.get', { key: 'chat' } as never, ((_$: unknown, _e: unknown, next: { (e: unknown): Promise<{ value?: { value?: unknown } }> }) => next(_e).then(r => (r.value?.value === undefined ? { value: { value: world.saved, version: 1 } } : r))) as never) // a reopened chat: what it kept is back before it starts
  on('state.set', (_$, e, next) => { const w = e as unknown as { key: string; value: unknown; lasts?: string }; if (w.key === 'chat') (world.kept ??= []).push({ value: w.value, lasts: w.lasts }); return next(e) })
  on('agent.register', (_$, e) => (world.agents.push(e.name), { value: { agent: `autopilot:${e.name}` } }) as never)
  on('ui.log', () => ({ value: undefined }) as never)
  on('prompt.submit', (_$, e) => (world.submitted.push(e.text), { text: e.text }) as never)
  on('agent.spawn', (_$, e) => ({ model: e.model ?? 'x', agentId: world.many === undefined ? 'a1' : `a${++world.many}` }) as never) // many: every helper gets its own id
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
  on('session.compact', (_$, e) => (world.commands.push('compact'), (world.focusOf ??= []).push(e.instructions), (world.compactFocus = e.instructions), (world.ctx = 60_000), { messages: [{ role: 'user', text: 'summary', toolUses: [] }] }) as never)
  on('model.fork', () => (world.handoffModel = 'fork', { value: { isAnswered: true, text: 'TOPIC: Old login page\n## Done\n- built the login form', usage: U } }) as never)
  on('session.append', async (_$, e, next) => (world.appended.push(JSON.stringify(e.message)), next(e)))
  on('prompt.fill', (_$, e) => ((world.filled ??= []).push(e.text), { isFilled: true }) as never)
  on('session.cwd', () => ({ value: 'C:/xampp/htdocs/Demo' }) as never)
  on('fs.exists', (_$, e) => ({ value: /\.git$/.test(e.path) ? world.isRepo !== false : !!world.hasGraph }) as never)
  on('process.run', (_$, e) => {
    if (world.noCli && e.argv[0] === 'claude') return { deny: "failed to start: ENOENT: Command 'claude' not found" } as never
    if (world.noCli && /ProcessId=|PPID/.test(String(e.argv.at(-1)))) return { value: { exitCode: 0, stdout: 'C:\\Apps\\Claude\\claude.exe\r\n', stderr: '' } } as never
    if (world.stuckUntilAdded && e.argv[2] === 'update') {
      const out = world.graphRuns.some(r => r.includes('marketplace add')) ? 'updated from 0.14.1 to 0.30.0' : 'autopilot is already at the latest version (0.14.1).'
      world.graphRuns.push(e.argv.join(' '))
      return { value: { exitCode: 0, stdout: out, stderr: '' } } as never
    }
    ;(world.runs ??= []).push(e.argv.join(' '))
    const clean = String(e.argv[1] ?? '').endsWith('clean.js')
    if (clean || e.argv[2] === 'uninstall') world.cleanRuns.push(e.argv.slice(clean ? 2 : 0).join(' '))
    else if (e.argv[0] !== 'node') world.graphRuns.push(`${e.argv.join(' ')} @ ${e.init?.cwd}`)
    if (clean && world.cleanFail) return { value: { exitCode: 1, stdout: '', stderr: world.cleanFail } } as never
    if (e.argv[2] === 'update' && world.updateOut) return { value: { exitCode: 0, stdout: world.updateOut, stderr: '' } } as never
    if (String(e.argv[1] ?? '').endsWith('lifetime.js')) return { value: { exitCode: world.life === undefined ? 1 : 0, stdout: world.life ?? '', stderr: '' } } as never
    if (String(e.argv[1] ?? '').endsWith('steps.js')) world.compared = (world.compared ?? 0) + 1
    if (String(e.argv[1] ?? '').endsWith('steps.js')) return { value: { exitCode: 0, stdout: world.compare ?? 'null', stderr: '' } } as never
    return { value: { exitCode: 0, stdout: clean ? JSON.stringify(world.cleanOut[String(e.argv[2])] ?? {}) : '', stderr: '' } } as never
  })
  on('tool.call', () => world.tool as never)
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'engine', scope: 'shared' }] }) as never)
  on('turn.step', async function* (_$, e) {
    world.seen = { model: e.model, effort: e.effort }
    // answers: the version each short name stands for, as the API would report it
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], usage: world.answers ? { ...U, model: world.answers[e.model] ?? e.model } : null } as never
  })
  await $.session.start({ source: 'startup', cwd: 'C:\\demo', surface: 'terminal', isInteractive: true } as never)
  last = world
  return world
}

let last: World
const say = ($: Engine, text: string, kind = 'composer') => $.prompt.submit({ text, origin: { kind }, wait: false } as never)
async function step($: Engine, effort = 'medium', model = 'claude-opus-5-5', index = 0) {
  for await (const _ of $.turn.step({ turnId: 't1', index, model, effort, messageCount: 1 } as never)) { /* drain */ }
  return last.seen!
}

// The bar's drawn cards, not counting the on/off switch pictures (alt On or Off).
const cardCount = async (ui: { findAll: (q: never) => Promise<unknown[]> }) => ((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).filter(x => !['On', 'Off', '', 'How Autopilot works', 'Tour finished', ...SECTIONS.map(s => s.name)].includes(x.props.alt ?? '-')).length
// The desktop band renames its buttons and switch click layers after each press (key~n): an element's key as drawn now.
const keyOf = async (ui: { findAll: (q: never) => Promise<unknown[]> }, key: string) => {
  const all = [...((await ui.findAll({ type: 'Button' } as never)) as { key?: string }[]), ...((await ui.findAll({ type: 'Client' } as never)) as { key?: string }[])]
  return all.find(x => x.key?.replace(/~\d+$/, '') === key)?.key ?? key
}
// Settings shows one tab at a time.
const openTab = async (ui: { press: (t: never) => Promise<unknown>; findAll: (q: never) => Promise<unknown[]> }, tab: string) => ui.press({ key: await keyOf(ui, `tab-${tab}`) } as never)
// A switch is pressed by clicking its picture (the Client laid over it); the word beside it is plain text.
// In the desktop's Settings it is a button.
const flip = async (ui: { post: (d: never, s?: never) => Promise<void>; press: (t: never) => Promise<unknown>; findAll: (q: never) => Promise<unknown[]> }, key: string) => {
  const hit = await keyOf(ui, `${key}-hit`)
  return ((await ui.findAll({ type: 'Button' } as never)) as { key?: string }[]).some(b => b.key === hit) ? ui.press({ key: hit } as never) : ui.post({ press: true } as never, { in: hit } as never)
}
const word = async (ui: { find: (q: never) => Promise<unknown>; findAll: (q: never) => Promise<unknown[]> }, key: string) => {
  const n = (await ui.find({ key: await keyOf(ui, key) } as never)) as { text?: string; props?: { label?: string } } | undefined
  return n?.props?.label ?? n?.text
}
const switchAlt = async (ui: { findAll: (q: never) => Promise<unknown[]> }) => ((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).find(x => x.props.alt === 'On' || x.props.alt === 'Off')?.props.alt

// Hours of the mod's own ticks go by in these: on a busy computer that takes longer than the usual 5 seconds.
const SLOW = { timeoutMs: 30_000 }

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
  expect(await step($, 'max')).toEqual({ model: 'sonnet', effort: 'medium' })
  w.answer = 'OPUS HIGH'
  await say($, 'Plan the move of the billing service to the new queue')
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('models: no version is written in; a pick keeps the version the chat is on, else the short name for the newest', async ($, on) => {
  for (const id of Object.values(L.MODELS)) expect(/\d/.test(id)).toBe(false)
  await boot($, on, { answer: 'OPUS HIGH SOLO' })
  await say($, 'Plan the move of the billing service to the new queue')
  expect((await step($, 'medium', 'claude-opus-5-6')).model).toBe('claude-opus-5-6') // the person's own Opus, not another one
  expect((await step($, 'medium', 'claude-opus-9-1')).model).toBe('claude-opus-9-1') // a release this mod has never heard of
  expect((await step($, 'medium', 'claude-sonnet-5-6')).model).toBe('opus') // another family: Claude Code's newest
})

test('models: in a locked chat a version picked with /model is followed, and the family stays', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS MEDIUM SOLO SAME', ctx: 125_000, history: ['Redesign the pricing page'] })
  await say($, 'Redesign the pricing page')
  expect((await step($, 'medium', 'claude-opus-5-5')).model).toBe('claude-opus-5-5')
  w.answer = 'SONNET LOW SOLO SAME'
  await say($, 'make the heading a bit bigger')
  expect((await step($, 'medium', 'claude-opus-5-6')).model).toBe('claude-opus-5-6')
})

test('models: in a locked chat, picking another family with /model never moves it to a newer version of the one it is on', async ($, on) => {
  await boot($, on, { answer: 'OPUS MEDIUM SOLO SAME', ctx: 125_000, history: ['Redesign the pricing page'] })
  await say($, 'Redesign the pricing page')
  expect((await step($, 'medium', 'claude-opus-5-5')).model).toBe('claude-opus-5-5')
  await say($, 'now the footer of the pricing page')
  expect((await step($, 'medium', 'claude-sonnet-5-6')).model).toBe('claude-opus-5-5') // 'opus' would be 5.6 and re-write the cache
})

test('the model check leaves room for a model that always thinks, at low effort', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM SOLO' })
  await say($, 'Write a CSV export for the reports screen')
  expect(w.check).toEqual({ model: 'sonnet', maxTokens: 2000, effort: 'low' })
})

test('call-only plugins are listed by name under their own line; the others keep a description', () => {
  const out = L.trimListing('- graphify: Any codebase question\n- superpowers:brainstorming: You MUST use this before any creative work\n- superpowers:writing-plans: Use when you have a spec\n- taste-skill:design-taste-frontend: Anti-slop frontend skill\n- impeccable:impeccable: Use when the user wants to design')
  expect(out.split('\n')).toEqual(['- graphify: Any codebase question', L.ON_DEMAND_NOTE, '- impeccable: impeccable (Use when the user wants to design)', L.CALL_ONLY_NOTE, '- superpowers: brainstorming; writing-plans', '- taste-skill: design-taste-frontend'])
  expect(out).not.toContain('MUST')
  expect(L.trimListing('- superpowers:brainstorming: You MUST use this')).toBe(`${L.CALL_ONLY_NOTE}\n- superpowers: brainstorming`)
})

test('models: a full id pinned in the store wins over the chat version', () => {
  expect(L.modelFor('claude-opus-5-5', 'claude-opus-5-6')).toBe('claude-opus-5-5')
  expect(L.modelFor('opus', undefined)).toBe('opus')
  expect(L.modelFor('sonnet', 'claude-fable-5-2')).toBe('sonnet')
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
  expect(await step($, 'max')).toEqual({ model: 'sonnet', effort: 'medium' })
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
  expect(await spawn({ subagentType: 'Explore' })).toBe('haiku')
  expect(await spawn({ subagentType: 'general-purpose' })).toBe('x')
  expect(await spawn({ subagentType: 'claude-code-guide' })).toBe('x')
  expect(await spawn({ subagentType: 'Explore', model: 'opus' })).toBe('opus')
})

test('escalation: the same command failing twice steps Sonnet medium up to Sonnet high', async ($, on) => {
  await boot($, on, { answer: 'NORMAL', tool: { result: 'fail', text: 'Error', isError: true } })
  await say($, 'Make the failing date parser tests pass please')
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  expect((await step($)).model).toBe('sonnet')
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  expect(await step($, 'max')).toEqual({ model: 'sonnet', effort: 'high' })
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
  expect(await step($)).toEqual({ model: 'sonnet', effort: 'low' })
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
  expect(await step($)).toEqual({ model: 'sonnet', effort: 'low' })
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

test('model lock: a small locked Sonnet chat that needs Opus switches in place, with nothing summarized away', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM', ctx: 95_000, history: ['Add the settings page'] })
  await say($, 'Add the settings page')
  expect((await step($, 'medium', 'claude-sonnet-5-5')).model).toBe('claude-sonnet-5-5')
  w.answer = 'OPUS HIGH'
  const r = await say($, 'Plan the architecture of the new payments service')
  expect((r as { drop?: string } | undefined)?.drop).toBeUndefined()
  for (let i = 0; i < 20; i++) await w.clock!.advance(10)
  expect(w.commands).toEqual([])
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
  expect(await step($)).toEqual({ model: 'sonnet', effort: 'medium' })
  await say($, '!opus <system-reminder>x</system-reminder>')
  await say($, '<system-reminder>x</system-reminder>\n<task-notification>done</task-notification>')
  expect(w.classified).toBe(1)
})

test("the desktop app's messages (unclassified origin) are routed; notifications and peers are not", async ($, on) => {
  const w = await boot($, on, { answer: 'HARD' })
  await say($, 'Plan the architecture of the new payments service', 'unclassified')
  expect(w.classified).toBe(1)
  expect((await step($, 'medium', 'claude-sonnet-5-5')).model).toBe('opus')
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
  expect(await step($, 'low')).toEqual({ model: 'sonnet', effort: 'low' })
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
  expect(await step($)).toEqual({ model: 'sonnet', effort: 'medium' })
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

test('a cold cache frees the model: over an hour away it may leave Opus, under an hour it stays locked', SLOW, async ($, on) => {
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
  expect((await step($)).model).toBe('sonnet')
})

test('a typed /compact frees the model for the next message, once', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH', ctx: 45_000, history: ['Plan the rewrite'] })
  await say($, 'Plan the rewrite')
  await step($)
  w.ctx = 110_000
  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'x', toolUses: [] }] } as never)
  w.ctx = 110_000 // still past the lock after the summary, and big enough (65k) that moving up shortens first
  w.answer = 'SONNET LOW SAME'
  await say($, 'Rename the helper in that file')
  expect((await step($)).model).toBe('sonnet')
  w.answer = 'OPUS HIGH SAME'
  await say($, 'Rename the other helper as well')
  expect(await step($)).toEqual({ model: 'sonnet', effort: 'high' })
})

test('moving up in a long chat shortens it in place, then runs on the new model', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM', history: ['Restart the dev server'] })
  await say($, 'Restart the dev server')
  expect((await step($)).model).toBe('sonnet')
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
  expect(w.store!.off).toBe(true)
  expect(await cardCount(ui)).toBe(0) // Settings stays, in place of the bar's cards
  const before = w.classified
  await say($, 'Refactor the payment queue locking and add tests for it')
  expect(w.classified).toBe(before)
  expect(await step($, 'medium', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' })
  await flip(ui, 'p-all')
  expect(w.store!.off).toBe(false)
  await ui.press({ key: await keyOf(ui, 'prefs-done') } as never)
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
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'terminal', ...BAND })
  expect(await ui.find({ key: await keyOf(ui, 'p-ask-b') } as never)).toBeUndefined()
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  expect((await word(ui, 'p-stepup-b'))).toBe('On')
  expect(await word(ui, 'p-ask-b')).toBeUndefined() // one tab at a time
  await openTab(ui, 'long')
  expect((await word(ui, 'p-ask-b'))).toBe('Off') // automatic by default
  await flip(ui, 'p-ask')
  expect(w.store!.ask).toBe('on')
  expect((await ui.find({ type: 'Button', key: await keyOf(ui, 'longAt-150000') } as never))?.props.label).toBe('✓ Later')
  await ui.press({ key: await keyOf(ui, 'longAt-0') } as never)
  expect(w.store!.longAt).toBe(0)
  expect((await ui.find({ type: 'Button', key: await keyOf(ui, 'longAt-0') } as never))?.props.label).toBe('✓ Never')
  await openTab(ui, 'main')
  await flip(ui, 'p-route')
  expect(w.store!.mode).toBe('off')
  await ui.press({ key: await keyOf(ui, 'reset-b') } as never)
  expect(w.store).toMatchObject({ ask: 'off', longAt: 100_000, mode: 'auto', maxEffort: 'xhigh' })
  await ui.press({ key: await keyOf(ui, 'prefs-done') } as never)
  expect(await ui.find({ key: await keyOf(ui, 'p-ask-b') } as never)).toBeUndefined()
  await ui.unmount()
})

test('desktop: a press renames the band buttons and switch click layers, so the app has nothing clicked to scroll back to; the terminal keeps its keys', async ($, on) => {
  await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const gear = await keyOf(ui, 'prefs')
  await ui.press({ key: gear } as never)
  expect(await ui.find({ type: 'Button', key: gear } as never)).toBeUndefined()
  await openTab(ui, 'long')
  const hit = await keyOf(ui, 'p-ask-hit')
  await flip(ui, 'p-ask')
  expect(await ui.find({ type: 'Button', key: hit } as never)).toBeUndefined()
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'p-ask-hit') } as never)).toBeDefined()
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
  await openTab(ui, 'long')
  expect(await word(ui, 'p-ask-b')).toMatch(/^(○ )?Off$/)
  await press('p-ask')
  expect(w.store!.ask).toBe('on')
  expect(await word(ui, 'p-ask-b')).toMatch(/^(● )?On$/)
  await openTab(ui, 'main')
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
  expect(await step($, 'max', 'claude-sonnet-5-5')).toEqual({ model: 'opus', effort: 'high' })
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

// ---------- Compact + Clear with "ask first": the card says it clears, and offers Compact too
const clearAsk = async ($: Engine, on: On, press: string) => {
  const w = await boot($, on, { store: { ask: 'on', shortenHow: 1 }, answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const r = await say($, 'Now write a CSV export for the reports screen')
  expect(r).toMatchObject({ drop: expect.stringContaining('suggests clearing this chat') })
  await w.clock!.advance(1000)
  expect([w.commands, w.submitted]).toEqual([[], []]) // nothing happens before an answer
  expect(await ui.find({ type: 'Text', text: /Clear this chat and start fresh/ } as never)).toBeDefined()
  await ui.press({ key: await keyOf(ui, press) } as never)
  await w.clock!.advance(3000)
  expect(w.submitted).toEqual(['Now write a CSV export for the reports screen'])
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'keep') } as never)).toBeUndefined()
  await ui.unmount()
  return w
}
test('ask first with Compact + Clear: Clear clears the chat and starts fresh from the note', async ($, on) => {
  const w = await clearAsk($, on, 'fresh')
  expect(w.commands).toEqual(['clear'])
  expect(w.appended.join()).toContain('Handoff note')
})
test('ask first with Compact + Clear: Compact keeps the chat', async ($, on) => {
  const w = await clearAsk($, on, 'compact')
  expect(w.commands).toEqual(['compact'])
  expect(w.compactFocus).toContain('new, unrelated task')
})
test('ask first with Compact + Clear: Keep going does neither', async ($, on) => {
  expect((await clearAsk($, on, 'keep')).commands).toEqual([])
})
test('ask first with Compact + Clear: a long chat on the same task offers to shorten, not to clear', async ($, on) => {
  const w = await boot($, on, { store: { ask: 'on', shortenHow: 1 }, answer: 'NORMAL SAME', ctx: 250_000, history: ['Finish the login page validation messages'] })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  expect(await say($, 'Now make the error text red under each field')).toMatchObject({ drop: expect.stringContaining('suggests shortening') })
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'compact') } as never)).toBeUndefined()
  expect(w.commands).toEqual([])
  await ui.unmount()
})
test('settings: the ask switch sits under the Compact + Clear choice and names what it asks about', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'terminal', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  const texts = async () => ui2text(ui as never)
  await openTab(ui, 'long')
  expect(await texts()).toContain('Ask before compacting')
  await ui.press({ key: await keyOf(ui, 'shortenHow-1') } as never)
  const all = await texts(), at = (s: string) => all.indexOf(s)
  expect(at('Ask before compacting or clearing')).toBeGreaterThan(at('How to shorten a chat'))
  expect(at('Helpers in a swarm')).toBe(-1) // on the Saving tokens tab
  await flip(ui, 'p-ask')
  expect([w.store!.shortenHow, w.store!.ask]).toEqual([1, 'on'])
  await ui.unmount()
})

// ---------- Usage: the number the Claude app shows
const card = (five: number | undefined, resetsAt: string | null = '2026-10-19T04:30:00.000Z') => JSON.stringify({ plan: { status: 'ok', plan: 'Pro', windows: [...(five === undefined ? [] : [{ label: '5-hour limit', percentUsed: five, resetsAt }]), { label: 'Weekly · all models', percentUsed: 61, resetsAt: '2026-10-22T06:00:00.000Z' }] } })
const own = ($: Engine, pct: number, changed: string[]) => $.session.measure({ context: { tokens: 1000, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: pct, resetsAt: '2026-10-19T04:30:00.000Z' }], changed } as never)

test("usage: the bar shows the app's own figure, the account address is not read, and other chats get it too", async ($, on) => {
  const w = await boot($, on, { app: card(47), five: 76 })
  await w.clock!.advance(6000)
  expect(await barText($)).toContain('47%')
  expect(await barText($)).toContain('61%')
  expect(w.fetches).toBe(0)
  expect(JSON.parse(Object.entries(w.files).find(([k]) => k.endsWith('usage.json'))![1]).five).toMatchObject({ pct: 47, app: true })
  await own($, 52, ['rateLimits']) // a chat's own figure does not move it away from what the app shows
  expect(await barText($)).toContain('47%')
})

test('usage: a reset shows within half a minute and the old number does not come back with the next replies', async ($, on) => {
  const w = await boot($, on, { app: card(47) })
  await own($, 47, ['context', 'rateLimits'])
  await w.clock!.advance(6000)
  w.app = card(undefined)
  await w.clock!.advance(30_000)
  expect(await barText($)).toContain(' 0%')
  for (let i = 0; i < 3; i++) { await own($, 47, ['context']); await w.clock!.advance(5000) }
  expect(await barText($)).not.toContain('47%')
})

test('usage: the same after a reset where the app has no usage card, from the account address', async ($, on) => {
  const w = await boot($, on, { five: 47 })
  await own($, 47, ['context', 'rateLimits'])
  await w.clock!.advance(6000)
  expect(await barText($)).toContain('47%')
  w.five = 0
  await w.clock!.advance(30_000)
  await own($, 47, ['context'])
  await own($, 47, ['rateLimits']) // the limit status changed, the figure did not
  expect(await barText($)).not.toContain('47%')
  expect(w.appCalls! < 6).toBe(true) // not there: asked a few times, each time later, not every few seconds
})

test('usage: when the app cannot say right now, the account address answers, and the app is asked again', async ($, on) => {
  const w = await boot($, on, { app: '{"plan":{"status":"unavailable"}}', five: 33 })
  await w.clock!.advance(1000)
  expect(await barText($)).toContain('33%')
  w.app = card(35)
  await w.clock!.advance(35_000)
  expect(await barText($)).toContain('35%')
})

test('settings: the before and now table', async ($, on) => {
  const T = (n: number, usd: number, sec: number) => ({ n, usd: n * usd, sec: n * sec })
  await boot($, on, { store: {}, compare: JSON.stringify({ since: Date.parse('2026-10-19T02:00:00Z'), before: [T(9, 0.3, 30), T(9, 1, 180), T(9, 3.4, 840)], now: [T(5, 0.24, 30), T(1, 1, 60), T(0, 0, 0)] }) })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await last.clock!.advance(50)
  await openTab(ui, 'compare')
  const all = await ui2text(ui as never)
  for (const s of ['One message', '$0.30 · 30s', '$0.24 · 30s', '−20% · same', '1 of 5 messages', '$3.40 · 14 min']) expect(all).toContain(s)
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
  expect(await step($)).toEqual({ model: 'sonnet', effort: 'medium' })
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
  expect(r.text).toContain('- agent-skills: build (Implement tasks incrementally); spec (Write a spec)') // names keep the start of their description
  expect(r.text).toContain('- productivity: start')
  expect(r.text).not.toContain('- agent-skills:build:') // the full entry is replaced by the short one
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
  expect((r as { text: string }).text).toContain('"Rewrite the about section so it sounds more professional" → Opus Medium')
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
  await openTab(ui, 'tools')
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
  expect(s.map(x => x.id)).toEqual(['intro', 'autopilot:lean', 'autopilot:swarm', 'autopilot:graph'])
  expect(s[1]!.scope).toBe('session')
  expect(s[1]!.text).toContain('Writing, advice, design and explanations')
})

test('no rules when Lean code and swarming are off and there is no map', async ($, on) => {
  await boot($, on, { store: { lean: 'off', swarm: 'off' }, hasGraph: false })
  expect((await compose($, on)).map(x => x.id)).toEqual(['intro'])
})

test('no map rule when CLAUDE.md already has one', async ($, on) => {
  const w = await boot($, on, { hasGraph: true, files: { ['*/.claude/CLAUDE.md']: '## graphify\nrules' } })
  expect((await compose($, on)).map(x => x.id)).toEqual(['intro', 'autopilot:lean', 'autopilot:swarm'])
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

test('between turns the mascot looks around, plays an activity, and sleeps after 15 minutes, in the full card and minimized', SLOW, async ($, on) => {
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

test('minimized: one row that never wraps, with less in it when the column is narrow, and Expand always there', async ($, on) => {
  const w = await boot($, on, { store: { mini: true } })
  const says = async (columns: number) => {
    const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'AbovePrompt', props: { ...(BAND.props as object), bodyColumns: columns } as never })
    await w.clock!.advance(10)
    const boxes = (await ui.findAll({ type: 'Box' } as never)) as { key?: string; props: { key?: string; flexWrap?: string } }[]
    expect(boxes.length > 2).toBe(true)
    expect(boxes.some(b => b.props.flexWrap === 'wrap')).toBe(false)
    const pics = (await ui.findAll({ type: 'Svg' } as never)) as { props: { alt: string; width?: number; height?: number } }[]
    for (const p of pics) expect(!!p.props.width && !!p.props.height).toBe(true) // its place is kept while it loads
    expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'expand') } as never)).toBeDefined()
    await ui.unmount()
    return pics.map(p => p.props.alt).join(' | ')
  }
  const wide = await says(120), slim = await says(25)
  for (const s of ['5-hour', 'Week', 'Lifetime']) expect(wide).toContain(s)
  expect(slim).toContain('5-hour')
  for (const s of ['Week', 'Lifetime']) expect(slim).not.toContain(s)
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
  await openTab(ui, 'tools')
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
  await openTab(ui, 'tools')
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
  await openTab(ui, 'tools')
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

// ---------- Swarm: a big job in separate parts goes to several Sonnet helpers at once, led by Opus
const JOB = 'Write a test file for every module in src, there are twelve of them'
const start = ($: Engine, type = 'autopilot:worker') => $.agent.spawn({ description: 'd', prompt: 'x', subagentType: type } as never) as Promise<{ deny?: string; agentId?: string }>
const finish = async ($: Engine, id: string, steps = 20, usage: object = handUse) => {
  for (let i = 0; i < steps; i++) for await (const _ of $.turn.step({ turnId: `h-${id}`, index: i, model: 'claude-sonnet-5-6', effort: 'medium', messageCount: 1, agentId: id } as never)) { /* drain */ }
  await $.turn.complete({ turnId: `h-${id}`, agentId: id, reason: 'answer', answer: 'done', durationMs: 1, isAborted: false, usage: { ...usage, model: 'claude-sonnet-5-6' } } as never)
}
const barText = async ($: Engine) => {
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const alts = ((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).map(x => x.props.alt ?? '').join('|')
  await ui.unmount()
  return alts
}

test('swarm: on by default; a job in separate parts gets the swarm note and an Opus lead at high effort, also when Sonnet was picked', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM SWARM', store: {} })
  await say($, JOB)
  expect(w.submitted.at(-1)).toContain(JOB)
  expect(w.submitted.at(-1)!.split(L.SWARM_MARK).length).toBe(2)
  expect(w.submitted.at(-1)).toContain('Split it into 2 to 5 parts')
  expect(w.toasts!.join()).toContain('Opus plans it and Sonnet helpers')
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
  w.answer = 'OPUS XHIGH SOLO'
  await say($, 'Is this sign-in code safe against replayed tokens?')
  expect(w.submitted.at(-1)).not.toContain(L.SWARM_MARK)
})

test('swarm: never with a file attached, on a locked model, on a fixed model, near the usage limit or with the setting off', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM', store: {}, five: 90 })
  await w.clock!.advance(6000)
  await say($, JOB)
  expect(w.submitted.at(-1)).toBe(JOB) // 90% of the 5-hour limit used: the parts could be cut off half done
  w.five = 40
  await w.clock!.advance(120_000)
  await say($, `${JOB}, please`)
  expect(w.submitted.at(-1)).toContain(L.SWARM_MARK)
  await $.prompt.submit({ text: 'Turn all of these into separate pages', origin: { kind: 'composer' }, wait: false, attachments: [{ kind: 'image' }] } as never)
  expect(w.submitted.at(-1)).toBe('Turn all of these into separate pages')
  await say($, '?fable')
  await say($, 'Document every endpoint in the api folder, one page each')
  expect(w.submitted.at(-1)).toBe('Document every endpoint in the api folder, one page each')
  await say($, '?on')
  w.store!.swarm = 'off'
  await say($, 'Translate every page in the docs folder to Malay')
  expect(w.submitted.at(-1)).toBe('Translate every page in the docs folder to Malay')
  w.store!.hand = 'on' // the single helper is its own setting, and takes the job when no swarm may
  await say($, 'Translate every page in the docs folder to Tamil')
  expect(w.submitted.at(-1)).toContain('Spawn autopilot:worker')
  expect(w.submitted.at(-1)).not.toContain(L.SWARM_MARK)
  w.store!.swarm = 'on'
  await $.command.run({ command: 'route', args: 'sonnet' } as never)
  await say($, 'Translate every page in the docs folder to Chinese')
  expect(w.submitted.at(-1)).toBe('Translate every page in the docs folder to Chinese')
})

test('swarm: no more helpers at once than the setting, also when they are all started in one message', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM', store: { swarmMax: 3 }, many: 0 })
  await say($, JOB)
  expect(w.submitted.at(-1)).toContain('Split it into 2 to 3 parts')
  const all = await Promise.all([1, 2, 3, 4, 5].map(() => start($)))
  expect(all.filter(r => r.agentId).length).toBe(3)
  expect(all.filter(r => r.deny).map(r => r.deny)).toEqual([L.swarmFull(3), L.swarmFull(3)])
  expect((await start($, 'Explore')).deny).toBeUndefined() // other helpers are not counted
  await finish($, all.find(r => r.agentId)!.agentId!)
  expect((await start($)).deny).toBeUndefined()
  expect((await start($)).deny).toBe(L.swarmFull(3))
})

test('swarm: the bar counts the helpers, and the whole swarm is measured once, when the last one is in', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM', store: {}, ctx: 60_000, many: 0 })
  await say($, JOB)
  await step($)
  for (let i = 0; i < 3; i++) await start($)
  expect(await barText($)).toContain('swarm: 3 of 3 helpers working')
  await finish($, 'a2')
  expect(await barText($)).toContain('swarm: 2 of 3 helpers working')
  expect(w.store!.swarmTally).toBeUndefined()
  await finish($, 'a1')
  await finish($, 'a3')
  expect(await barText($)).not.toContain('working')
  const t = w.store!.swarmTally as L.HandTally
  expect([t.n, t.last.length, t.paused]).toEqual([1, 1, false])
  expect(t.saved).toBeGreaterThan(0)
  expect(w.store!.handTally).toBeUndefined()
  expect(w.toasts!.filter(x => x.includes('3 helpers did 60 steps')).length).toBe(1)
  expect(String(await $.command.run({ command: 'why', args: '' } as never).then(r => (r as { text?: string }).text))).toContain('Swarm: 3 helpers did 60 steps')
})

test('swarm: a helper that stopped without a count, or was never heard of again, holds nothing up', { timeoutMs: 30_000 }, async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM', store: { swarmMax: 3 }, many: 0 })
  await say($, JOB)
  for (let i = 0; i < 3; i++) await start($)
  await $.turn.complete({ turnId: 'h', agentId: 'a1', reason: 'aborted', answer: '', durationMs: 1, isAborted: true } as never)
  expect(await barText($)).toContain('swarm: 2 of 2 helpers working')
  expect((await start($)).deny).toBeUndefined()
  expect((await start($)).deny).toBe(L.swarmFull(3))
  await w.clock!.set(Date.parse('2026-10-19T03:30:00Z'))
  expect((await start($)).deny).toBeUndefined() // an hour without a step
  await $.session.end({ reason: 'clear' } as never)
  for (let i = 0; i < 3; i++) expect((await start($)).deny).toBeUndefined()
})

test('swarm: five that cost more together stop it from starting by itself; /swarm still works and the switch lifts the pause', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM', store: { swarmTally: { n: 5, saved: -1, last: [-0.2, -0.2, -0.2, -0.2, -0.2], paused: true } }, many: 0 })
  await say($, JOB)
  expect(w.submitted.at(-1)).toBe(JOB)
  expect((await compose($, on)).map(x => x.id)).not.toContain('autopilot:swarm')
  await $.command.run({ command: 'swarm', args: 'convert every page in docs to Markdown' } as never)
  await w.clock!.advance(400)
  expect(w.submitted.at(-1)).toContain(L.SWARM_MARK)
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await openTab(ui, 'swarm')
  await flip(ui, 'p-swarm')
  await flip(ui, 'p-swarm')
  await ui.unmount()
  expect([w.store!.swarm, w.store!.swarmTally]).toEqual(['on', undefined])
  await say($, 'Write a test file for every page in the app folder')
  expect(w.submitted.at(-1)).toContain(L.SWARM_MARK)
})

test('swarm: a losing one is said as it is, and the fifth pauses it', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM', store: { swarmTally: { n: 4, saved: -0.4, last: [-0.1, -0.1, -0.1, -0.1] } }, many: 0 })
  await say($, JOB)
  await step($)
  await start($)
  await finish($, 'a1', 1, { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 10_000 })
  expect(w.toasts!.at(-1)).toContain('% more than doing them in this chat. The last five swarms together cost more')
  expect((w.store!.swarmTally as L.HandTally).paused).toBe(true)
})

test('swarm: while helpers work the chat is not shortened or cleared, and it is once they are done', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM', store: { longAt: 100_000 }, ctx: 50_000, many: 0 })
  await say($, JOB)
  await step($)
  await start($)
  w.ctx = 180_000
  await endOfTurn($)
  await w.clock!.advance(3000)
  expect(w.commands).toEqual([])
  w.answer = 'OPUS HIGH SOLO NEW'
  await say($, 'Write a short poem about the sea for my grandmother')
  await w.clock!.advance(3000)
  expect(w.commands).toEqual([])
  expect(w.submitted.at(-1)).toContain('grandmother')
  await finish($, 'a1')
  await endOfTurn($)
  await w.clock!.advance(3000)
  expect(w.commands).toEqual(['compact'])
})

test('swarm: a job held back while the chat is shortened still gets its note, with a compaction and with Compact + Clear', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM NEW', ctx: 120_000, history: ['Build the login page'], store: { longAt: 0, freshAt: 60_000 } })
  await say($, JOB)
  await w.clock!.advance(3000)
  expect(w.commands).toEqual(['compact'])
  expect(w.submitted.length).toBe(1)
  expect(w.submitted[0]).toContain(JOB)
  expect(w.submitted[0]!.split(L.SWARM_MARK).length).toBe(2)
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false } as never)
  w.ctx = 120_000
  w.store!.shortenHow = 1
  await say($, 'Translate every page in the docs folder to Malay')
  await w.clock!.advance(3000)
  expect(w.commands).toEqual(['compact', 'clear'])
  expect(w.submitted.at(-1)).toContain('to Malay')
  expect(w.submitted.at(-1)!.split(L.SWARM_MARK).length).toBe(2)
  expect((await step($, 'max')).effort).toBe('high')
})

test('swarm: with "Ask before shortening" on, the held job gets its note after either answer', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SWARM NEW', ctx: 120_000, history: ['Build the login page'], store: { longAt: 0, freshAt: 60_000, ask: 'on' } })
  for (const label of [/Keep going/, /Shorten/]) {
    w.submitted = []
    await say($, label.source === 'Shorten' ? 'Translate every page in the docs folder to Malay' : JOB)
    expect(w.submitted).toEqual([])
    const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
    const b = ((await ui.findAll({ type: 'Button' } as never)) as { key?: string; props: { label?: string } }[]).find(x => label.test(x.props.label ?? ''))!
    await ui.press({ key: b.key } as never)
    await w.clock!.advance(3000)
    await ui.unmount()
    expect(w.submitted.length).toBe(1)
    expect(w.submitted[0]!.split(L.SWARM_MARK).length).toBe(2)
    w.ctx = 200_000 // 50k past "Keep going": offered again
  }
})

test('hand-off: switching it off and on again in Settings lifts the pause', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH WORKER', ctx: 140_000, store: { hand: 'on', handTally: { n: 5, saved: -1, last: [-0.2, -0.2, -0.2, -0.2, -0.2], paused: true } } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await ui.press({ key: await keyOf(ui, 'prefs') } as never)
  await openTab(ui, 'swarm')
  await flip(ui, 'p-hand')
  await flip(ui, 'p-hand')
  await ui.unmount()
  expect(w.store!.handTally).toBeUndefined()
  await say($, 'Rename every component file in src to kebab-case and fix all the imports')
  expect(w.submitted.at(-1)).toContain(L.HAND_MARK)
})

test('/swarm: Opus leads, the job goes out once with the note; no job asks for one', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET LOW SOLO', store: { swarm: 'off' } })
  expect(((await $.command.run({ command: 'swarm', args: ' ' } as never)) as { text?: string }).text).toContain('Give the swarm a job')
  const r = await $.command.run({ command: 'swarm', args: 'sort the downloads folder by file type' } as never)
  expect((r as { text?: string }).text).toBe('Swarm started on: sort the downloads folder by file type')
  await w.clock!.advance(400)
  expect(w.submitted.length).toBe(1)
  expect(w.submitted[0]!.split(L.SWARM_MARK).length).toBe(2)
  expect(await step($, 'max')).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
  expect(w.registered).toContain('swarm')
})

test('/swarm keeps a model the person locked', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SOLO', store: {} })
  await say($, '?fable')
  await $.command.run({ command: 'swarm', args: 'sort the downloads folder by file type' } as never)
  await w.clock!.advance(400)
  expect(w.submitted.at(-1)).toContain(L.SWARM_MARK)
  expect((await step($, 'max')).model).toBe('fable')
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
  expect((await step($, 'max')).model).toBe('sonnet')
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
  await openTab(ui, 'tools')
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
  expect((await step($, 'max')).model).toBe('sonnet')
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
      const session = pick(['claude-opus-5-5', 'claude-sonnet-5-5'])
      const seen = await step($, pick(['low', 'medium', 'high', 'xhigh', 'max']), session)
      expect(['opus', 'sonnet']).toContain(L.familyOf(seen.model))
      if (L.familyOf(seen.model) === L.familyOf(session)) expect(seen.model).toBe(session) // never another version of the model the chat is on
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
  expect(((await ui.find({ type: 'Button', key: await keyOf(ui, 'do-update') } as never)) as unknown as { props: { label: string } }).props.label).toBe('Try again')
  expect(await ui.find({ type: 'Text', text: /did not install\. The version you have still works/ } as never)).toBeDefined()
  expect((w.toasts ?? []).some(t => /update|terminal/i.test(t))).toBe(false) // the card says it, not a toast
  await ui.unmount()
})

test('Update that worked says so on the card and asks for a restart; OK puts it away', async ($, on) => {
  const w = await boot($, on, { store: {}, remote: '0.40.0' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  await ui.press({ key: await keyOf(ui, 'do-update') } as never)
  expect(await ui.find({ type: 'Text', text: /0\.40\.0 is installed\. Quit and reopen Claude/ } as never)).toBeDefined()
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'later') } as never)).toBeUndefined()
  await ui.press({ key: await keyOf(ui, 'update-ok') } as never)
  expect(await ui.find({ type: 'Text', text: /0\.40\.0/ } as never)).toBeUndefined()
  await ui.unmount()
})

test('Update works where the claude command is not on PATH: the program this chat runs in does it', async ($, on) => {
  const w = await boot($, on, { store: {}, remote: '0.40.0', noCli: true })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  await ui.press({ key: await keyOf(ui, 'do-update') } as never)
  expect(w.graphRuns.map(r => r.split(' @ ')[0]).filter(r => !r.includes('plugin list'))).toEqual(['C:\\Apps\\Claude\\claude.exe plugin marketplace update autopilot', 'C:\\Apps\\Claude\\claude.exe plugin update autopilot@autopilot'])
  expect(w.graphRuns.every(r => r.startsWith('C:\\Apps\\Claude\\claude.exe '))).toBe(true)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'do-update') } as never)).toBeUndefined()
  await ui.unmount()
})

test('Update on a copy that stays put points it at GitHub again and updates once more', async ($, on) => {
  const settings = '{ "extraKnownMarketplaces": { "autopilot": { "source": { "source": "directory", "path": "C:/old/autopilot" } } } }'
  const w = await boot($, on, { store: {}, remote: '0.40.0', stuckUntilAdded: true, files: { '*/.claude/settings.json': settings } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await w.clock!.advance(10)
  await ui.press({ key: await keyOf(ui, 'do-update') } as never)
  const written = Object.entries(w.files).find(([k]) => !k.startsWith('*') && k.replace(/\\/g, '/').endsWith('.claude/settings.json'))?.[1] ?? ''
  expect(JSON.parse(written).extraKnownMarketplaces.autopilot.source).toEqual({ source: 'github', repo: 'ImLiquify/claude-autopilot' })
  expect(w.graphRuns.filter(r => r.startsWith('claude plugin update autopilot@autopilot')).length).toBe(2)
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'do-update') } as never)).toBeUndefined()
  await ui.unmount()
})

// ---------- The model lock (?fable), and Off.
const endOfTurn = ($: Engine) => $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false } as never)
const ui2text = async (ui: { findAll: (q: never) => Promise<unknown[]> }) => ((await ui.findAll({ type: 'Text' } as never)) as { text?: string }[]).map(x => x.text ?? '')
const DROP = (s: string) => ({ drop: expect.stringContaining(s) })

test('?fable alone locks Fable in this chat and sends nothing; the check still picks the effort of every message', async ($, on) => {
  const w = await boot($, on, { store: {}, answer: 'SONNET LOW SOLO' })
  expect(await say($, '?Fable')).toMatchObject(DROP('is locked in this chat only'))
  expect([w.submitted.length, w.classified]).toEqual([0, 0])
  await say($, 'what does git stash do')
  expect(await step($)).toEqual({ model: 'fable', effort: 'low' })
  w.answer = 'OPUS XHIGH SOLO'
  await say($, 'Design the sign-in for the whole platform')
  expect(await step($)).toEqual({ model: 'fable', effort: 'xhigh' })
  expect((await step($, 'medium', 'claude-fable-5-2')).model).toBe('claude-fable-5-2') // the version the person is on
  // Kept with this conversation, and nowhere the other chats could see it.
  expect(w.kept!.at(-1)).toEqual({ value: { pin: 'fable' }, lasts: 'transcript' })
  expect(JSON.stringify(w.store)).not.toContain('fable')
})

test('?fable with a message locks and sends only the message; ?on goes back to Autopilot, alone or with a message', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SOLO' })
  await say($, '?fable plan my launch')
  expect(w.submitted).toEqual(['plan my launch'])
  expect(await step($)).toEqual({ model: 'fable', effort: 'high' })
  expect(await say($, '?on')).toMatchObject(DROP('Autopilot picks the model again'))
  await say($, 'Now plan the second launch as well')
  expect((await step($)).model).toBe('claude-opus-5-5')
  await say($, '?haiku')
  w.answer = 'OPUS MEDIUM SOLO'
  await say($, '?on write the launch email')
  expect(w.submitted.at(-1)).toBe('write the launch email')
  expect(await step($)).toEqual({ model: 'claude-opus-5-5', effort: 'medium' })
})

test('look-alikes are ordinary messages, ?on with nothing locked says so, and ?model explains', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET LOW SOLO' })
  for (const s of ['?what is this', '?on the way home I had an idea', '?opuses']) await say($, s)
  expect(w.submitted).toEqual(['?what is this', '?on the way home I had an idea', '?opuses'])
  expect(await say($, '?on')).toMatchObject(DROP('No model is locked'))
  expect(await say($, '?model')).toMatchObject(DROP('?fable, ?opus, ?sonnet or ?haiku'))
  expect(w.kept?.some(k => (k.value as { pin?: string }).pin)).toBeFalsy()
  await say($, '?fable', 'plugin') // not typed by the person
  expect(w.submitted.at(-1)).toBe('?fable')
})

test('typed in the middle of a reply, the lock starts with the next message', async ($, on) => {
  await boot($, on, { answer: 'OPUS HIGH SOLO' })
  await say($, 'Plan the move of the billing service to the new queue')
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  expect((await step($)).model).toBe('claude-opus-5-5')
  expect(await $.prompt.submit({ text: '?fable', origin: { kind: 'composer' }, wait: false, turnId: 't1' } as never)).toMatchObject(DROP('starts with your next message'))
  expect((await step($, 'medium', 'claude-opus-5-5', 1)).model).toBe('claude-opus-5-5') // the same reply
  await endOfTurn($)
  await say($, 'Now the second half of the plan')
  expect((await step($)).model).toBe('fable')
})

test('a stuck turn on a locked model raises the effort and never the model, now or on the next message', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM SOLO', tool: { result: 'fail', text: 'Error', isError: true } })
  await say($, '?sonnet Make the failing date parser tests pass please')
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  expect(await step($)).toEqual({ model: 'sonnet', effort: 'medium' })
  for (let i = 0; i < 2; i++) await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  expect(await step($, 'medium', 'claude-opus-5-5', 1)).toEqual({ model: 'sonnet', effort: 'high' })
  for (let i = 0; i < 4; i++) await $.tool.call({ tool: 'Bash', command: 'npm run build' } as never)
  expect((await step($, 'medium', 'claude-opus-5-5', 2)).model).toBe('sonnet')
  await endOfTurn($)
  w.answer = 'OPUS HIGH SOLO SAME'
  await say($, 'try again')
  expect(await step($)).toEqual({ model: 'sonnet', effort: 'high' })
  expect(w.commands).toEqual([])
})

test('a long chat: the lock says what the first message costs, a long locked chat is still shortened, and ?on does not leave it on Fable', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH SOLO SAME', ctx: 125_000, history: ['Redesign the pricing page'] })
  await say($, 'Redesign the pricing page')
  await step($)
  expect(await say($, '?fable')).toMatchObject(DROP('about 125k tokens'))
  await say($, 'Carry on with the footer of that page')
  expect((await step($)).model).toBe('fable')
  expect(w.commands).toEqual([])
  w.ctx = 260_000
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await endOfTurn($)
  await w.clock!.advance(1500)
  expect(w.commands).toEqual(['compact'])
  await say($, 'and the header')
  expect((await step($)).model).toBe('fable')
  w.ctx = 125_000
  await say($, '?on')
  await say($, 'and the menu of that page')
  expect((await step($)).model).toBe('claude-opus-5-5')
})

test("?on after ?opus in a long chat: Autopilot's own rule holds, so it does not move down and re-save the chat", async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET LOW SOLO SAME', ctx: 125_000, history: ['Redesign the pricing page'] })
  await say($, '?opus make the heading a bit bigger')
  expect((await step($)).model).toBe('claude-opus-5-5')
  await say($, '?on')
  await say($, 'make the heading a bit smaller')
  expect((await step($)).model).toBe('claude-opus-5-5')
  expect(w.commands).toEqual([])
})

test("Autopilot's own Compact + Clear keeps the lock", async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET MEDIUM NEW', ctx: 160_000, history: ['Build the login page'], store: { shortenHow: 1, longAt: 150_000 } })
  await say($, '?fable')
  await say($, 'Write a short poem about the sea for my grandmother')
  for (let i = 0; i < 60 && !w.submitted.length; i++) await w.clock!.advance(50)
  expect(w.commands).toEqual(['clear'])
  expect(w.kept!.at(-1)).toEqual({ value: { pin: 'fable' }, lasts: 'transcript' }) // written again for the fresh chat
  expect((await step($)).model).toBe('fable')
})

test('/lock does the same as the ? words', async ($, on) => {
  await boot($, on, { answer: 'OPUS HIGH SOLO' })
  const lock = async (args: string) => ((await $.command.run({ command: 'lock', args } as never)) as { text: string }).text
  expect(await lock('')).toContain('?fable, ?opus, ?sonnet or ?haiku')
  expect(await lock('Fable')).toContain('locked in this chat only')
  await say($, 'Plan the move of the billing service to the new queue')
  expect((await step($)).model).toBe('fable')
  expect(await lock('off')).toContain('Autopilot picks the model again')
  expect(await lock('gpt')).toContain('?fable, ?opus, ?sonnet or ?haiku')
})

test('the bar: the lock line, the version that answered, and the lock with its way back', async ($, on) => {
  const w = await boot($, on, { answer: 'SONNET LOW SOLO', answers: { sonnet: 'claude-sonnet-5-6', fable: 'claude-fable-5-2' } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const hint = async (on: { find: (q: never) => Promise<unknown> } = ui) => ((await on.find({ type: 'Text', text: /in this chat/ } as never)) as { text?: string } | undefined)?.text
  const alts = async () => ((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).map(x => x.props.alt).join('|')
  expect(await hint()).toBe('Lock a model in this chat: ?fable ?opus ?sonnet ?haiku')
  await say($, 'what does git stash do')
  await step($)
  expect(await alts()).toContain('Sonnet 5.6 Low')
  expect(w.store!.ids).toEqual({ sonnet: 'claude-sonnet-5-6' })
  await say($, '?fable')
  expect(await hint()).toContain('🔒 Fable Low, locked in this chat. Type ?on for Autopilot')
  await say($, 'what does git add do')
  await step($)
  expect(await hint()).toBe('🔒 Fable 5.2 Low, locked in this chat. Type ?on for Autopilot')
  expect(await alts()).toContain('🔒 Fable 5.2 Low')
  await ui.unmount()
  const term = await $.ui.mount({ plugin: PLUGIN, surface: 'terminal', ...BAND })
  expect((await ui2text(term)).some(x => x.includes('Type /lock off for Autopilot'))).toBe(true)
  await term.unmount()
})

test('Off is off: a message, a step, a command, a helper, a compaction and a turn pass through unchanged, with nothing done beside them', async ($, on) => {
  const noisy = ['npm install', ...Array(400).fill('fetching packages...'), 'done'].join('\n')
  const w = await boot($, on, { firstRun: true, menu: 'claude-opus-5-5', newest: { opus: 'claude-opus-5-6' }, store: { off: true, trim: 'on', hand: 'on' }, hasGraph: false, answer: 'SONNET LOW NEW', ctx: 300_000, five: 97, remote: '9.9.9', history: ['Build the login page'], tool: { result: { stdout: noisy, stderr: '' } as never, text: noisy, isError: false } })
  await w.clock!.advance(120_000)
  for (const text of ['?fable', 'Refactor the payment queue locking and add tests for it', '+opus fix this']) {
    expect(await say($, text)).toMatchObject({ text })
    await $.turn.start({ text, turnId: 't1' } as never)
    expect(await step($, 'max', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'max' })
    for (let i = 0; i < 3; i++) expect(((await $.tool.call({ tool: 'Bash', command: 'npm install' } as never)) as { result: { stdout: string } }).result.stdout).toBe(noisy)
    await $.tool.call({ tool: 'Edit', file_path: 'C:/demo/a.ts', old_string: 'a', new_string: 'b' } as never)
    expect(((await $.agent.spawn({ description: 'd', prompt: 'x', subagentType: 'Explore' } as never)) as { model: string }).model).toBe('x')
    await endOfTurn($)
    await w.clock!.advance(60_000)
  }
  await $.session.compact({ trigger: 'auto', messages: [{ role: 'user', text: 'x', toolUses: [] }] } as never)
  expect(w.focusOf).toEqual([undefined])
  expect((await compose($, on)).map(x => x.id)).toEqual(['intro'])
  expect(await $.tool.describe({ tool: 'ScheduleWakeup', description: 'd', provider: { plugin: 'engine', tier: 'core' } } as never)).toEqual({ description: 'd' })
  expect(await $.agent.offer({ agent: 'autopilot:worker', description: 'd' } as never)).toEqual({ isOffered: false })
  // No requests, processes, files, model checks, agents, commands or notices.
  expect([w.asked, w.appCalls]).toEqual([undefined, undefined])
  expect({ fetches: w.fetches, runs: w.runs ?? [], writes: w.writes, classified: w.classified, agents: w.agents, registered: w.registered ?? [], toasts: w.toasts ?? [], commands: w.commands })
    .toEqual({ fetches: 0, runs: [], writes: [], classified: 0, agents: [], registered: [], toasts: [], commands: ['compact'] })
  expect(w.store).toMatchObject({ off: true, trim: 'on', hand: 'on' })
  expect(Object.keys(w.store!).sort()).toEqual(['hand', 'longAt', 'off', 'trim'])
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  expect([await switchAlt(ui), await cardCount(ui)]).toEqual(['Off', 0])
  expect(((await ui.findAll({ type: 'Button' } as never)) as unknown[]).length).toBe(0) // only the switch
  await flip(ui, 'power') // off in all chats: the only control left must really switch it on
  await w.clock!.advance(50)
  await ui.press({ key: await keyOf(ui, 'tour-skip') } as never) // on for the first time: the tour opens now
  expect([await switchAlt(ui), w.store!.off]).toEqual(['On', false])
  expect(w.registered).toContain('lock')
  expect(w.agents).toContain('worker')
  expect(w.fetches).toBeGreaterThan(0)
  await say($, 'what does git stash do')
  expect((await step($)).effort).toBe('low')
  await ui.unmount()
})

test('switched off in the middle of a chat: the clock stops, a held message goes back in the box, and it stays off after a /clear', async ($, on) => {
  const w = await boot($, on, { answer: 'OPUS HIGH NEW', ctx: 200_000, history: ['Build the login page'], store: { ask: 'on', longAt: 150_000 } })
  await say($, 'Write a short poem about the sea for my grandmother')
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await flip(ui, 'power')
  expect(w.filled).toEqual(['Write a short poem about the sea for my grandmother'])
  expect(w.kept!.at(-1)).toEqual({ value: { off: true }, lasts: 'transcript' })
  expect(await $.agent.offer({ agent: 'autopilot:worker', description: 'd' } as never)).toEqual({ isOffered: false })
  const before = [w.fetches, w.writes.length, (w.runs ?? []).length]
  await w.clock!.advance(300_000)
  expect([w.fetches, w.writes.length, (w.runs ?? []).length]).toEqual(before)
  await $.session.end({ reason: 'clear' } as never)
  await w.clock!.advance(500)
  await say($, 'hello')
  expect(await step($, 'max', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'max' })
  expect(((await $.command.run({ command: 'team', args: 'x' } as never)) as { text: string }).text).toContain('Autopilot is off')
  await ui.unmount()
})

test('off for all chats, switched on again from another chat: noticed at the next message', async ($, on) => {
  const w = await boot($, on, { store: { off: true }, answer: 'OPUS HIGH SOLO' })
  await say($, 'Plan the move of the billing service')
  expect((await step($, 'medium', 'claude-sonnet-5-5')).model).toBe('claude-sonnet-5-5')
  w.store!.off = false
  await say($, 'Plan the move of the billing service to the new queue')
  expect(await step($, 'medium', 'claude-sonnet-5-5')).toEqual({ model: 'opus', effort: 'high' })
  w.store!.off = true // and off again from there: within one tick of the clock
  await w.clock!.advance(6000)
  expect((await step($, 'medium', 'claude-sonnet-5-5')).model).toBe('claude-sonnet-5-5')
})

test('rarely used tools wait behind tool search while Autopilot and its setting are on; other tools stay in front', async ($, on) => {
  const w = await boot($, on)
  const placed = async (tool: string, more = {}) => ((await $.tool.describe({ tool, description: 'd', provider: { plugin: 'engine', tier: 'core' }, ...more } as never)) as { isDeferred?: boolean }).isDeferred
  expect(await placed('mcp__claude-artifacts__publish_files')).toBe(true)
  for (const t of ['Bash', 'Read', 'Edit', 'ToolSearch', 'mcp__Claude_Browser__navigate']) expect(await placed(t)).toBeUndefined()
  w.store!.later = 'off'
  expect(await placed('mcp__visualize__show_widget')).toBeUndefined()
})

test("a compaction Claude Code starts by itself keeps what the work needs; the person's own /compact and a helper's are left alone", async ($, on) => {
  const w = await boot($, on)
  const run = (more: object) => $.session.compact({ messages: [{ role: 'user', text: 'x', toolUses: [] }], ...more } as never)
  await run({ trigger: 'auto' })
  await run({ trigger: 'precompute' })
  await run({ trigger: 'manual' })
  await run({ trigger: 'auto', instructions: 'mine' })
  await run({ trigger: 'auto', agentId: 'a1' })
  expect(w.focusOf!.map(f => (f?.startsWith('Keep everything needed') ? 'careful' : f))).toEqual(['careful', 'careful', undefined, 'mine', undefined])
})

test('a finished message is logged with its model, effort, steps, cost and size, and the time with Autopilot on is kept for the comparison', SLOW, async ($, on) => {
  const w = await boot($, on, { store: {}, answer: 'OPUS MEDIUM SOLO', answers: { opus: 'claude-opus-5-6' } })
  const file = (name: string) => JSON.parse(Object.entries(w.files).find(([k]) => k.replace(/\\/g, '/').endsWith(`/autopilot/${name}`))![1])
  await say($, 'Rewrite the about section so it sounds more professional')
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await step($, 'medium', 'claude-sonnet-5-5')
  await step($, 'medium', 'claude-sonnet-5-5', 1)
  await endOfTurn($)
  await w.clock!.advance(50)
  const turn = file('trace.json').find((r: { event: string }) => r.event === 'turn')
  expect(turn).toMatchObject({ model: 'claude-opus-5-6', effort: 'medium', steps: 2, size: 1000, back: false })
  expect(turn.usd).toBeGreaterThan(0.002) // two steps and the check
  expect(Object.keys(file('on.json').chats)).toEqual(['old-session'])
  expect(((await $.command.run({ command: 'why', args: '' } as never)) as { text: string }).text).toContain('→ Opus 5.6 Medium')
  await w.clock!.advance(3_700_000)
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await step($, 'medium', 'claude-sonnet-5-5')
  await endOfTurn($)
  await w.clock!.advance(50)
  expect(file('trace.json').filter((r: { event: string }) => r.event === 'turn').at(-1)).toMatchObject({ steps: 1, back: true })
})

test('a reopened chat still has its lock', async ($, on) => {
  await boot($, on, { saved: { pin: 'fable' }, answer: 'OPUS HIGH SOLO' })
  await say($, 'Plan the move of the billing service to the new queue')
  expect(await step($)).toEqual({ model: 'fable', effort: 'high' })
})

test('a reopened chat that was switched off starts nothing', async ($, on) => {
  const w = await boot($, on, { saved: { off: true }, answer: 'OPUS HIGH SOLO' })
  await say($, 'Plan the move of the billing service to the new queue')
  expect(await step($, 'max', 'claude-sonnet-5-5')).toEqual({ model: 'claude-sonnet-5-5', effort: 'max' })
  expect([w.fetches, w.classified, w.registered ?? []]).toEqual([0, 0, []])
})

// ---------- Always the newest version, also when the app's menu is still on an older one.
const age = (w: World) => { for (const [k, v] of Object.entries(w.store!)) if (k.startsWith('newest:')) { const { opus } = v as { opus: { id: string; at: number } }; w.store![k] = { opus: { ...opus, at: opus.at - 7 * 3_600_000 } } } } // the lookup is now seven hours old
const NEW = { menu: 'claude-opus-5-6', newest: { opus: 'claude-opus-5-7' }, answers: { opus: 'claude-opus-5-7' }, answer: 'OPUS HIGH SOLO' }

test('a new release is used in a new chat although the menu is still on the old version; it is asked for once in six hours', async ($, on) => {
  const w = await boot($, on, { ...NEW, store: {}, turns: 1 })
  await w.clock!.advance(10)
  await say($, 'Plan the move of the billing service to the new queue')
  expect(await step($, 'medium', 'claude-opus-5-6')).toEqual({ model: 'opus', effort: 'high' })
  expect((await step($, 'medium', 'claude-opus-5-6', 1)).model).toBe('opus') // and the rest of the reply
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  expect(((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).map(x => x.props.alt).join('|')).toContain('Opus 5.7 High')
  await ui.unmount()
  for (let i = 0; i < 3; i++) { await $.turn.start({ text: 'x', turnId: `t${i}` } as never); await endOfTurn($); await w.clock!.advance(700_000) }
  expect(w.asked).toEqual(['opus'])
  age(w)
  await $.turn.start({ text: 'x', turnId: 't9' } as never)
  await w.clock!.advance(10)
  expect(w.asked).toEqual(['opus', 'opus'])
})

test('the menu is ahead of the short name, or nothing is known: the version in the menu is used', async ($, on) => {
  const w = await boot($, on, { ...NEW, menu: 'claude-opus-5-8', store: {}, turns: 1 })
  await w.clock!.advance(10)
  await say($, 'Plan the move of the billing service to the new queue')
  expect((await step($, 'medium', 'claude-opus-5-8')).model).toBe('claude-opus-5-8')
  w.newest = {} // the lookup fails from here on
  age(w)
  await w.clock!.advance(700_000)
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await w.clock!.advance(10)
  expect(w.asked!.length).toBe(2)
  expect((await step($, 'medium', 'claude-opus-5-8')).model).toBe('claude-opus-5-8')
})

test('a running chat is not re-read for a new version: it moves once it is shortened, or after an hour away', async ($, on) => {
  const w = await boot($, on, { ...NEW, newest: {}, store: {}, turns: 1, ctx: 50_000 })
  const at = async () => (await step($, 'medium', 'claude-opus-5-6')).model
  await say($, 'Plan the move of the billing service to the new queue')
  expect(await at()).toBe('claude-opus-5-6')
  w.newest = NEW.newest // released while the chat is open
  w.turns = 9
  await w.clock!.advance(700_000)
  await $.turn.start({ text: 'x', turnId: 't1' } as never)
  await w.clock!.advance(10)
  expect(w.asked!.length).toBe(2)
  await say($, 'and the second half of that plan')
  expect(await at()).toBe('claude-opus-5-6')
  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'x', toolUses: [] }] } as never)
  await say($, 'and the last part of that plan')
  expect(await at()).toBe('opus')
  await say($, 'and a summary of that plan')
  expect(await at()).toBe('opus') // and it stays there
})

test('after an hour away a running chat moves to the new version', SLOW, async ($, on) => {
  const w = await boot($, on, { ...NEW, store: { 'newest:other': { opus: { id: 'claude-opus-5-6', at: 9e15 } }, 'newest:desktop': { opus: { id: 'claude-opus-5-6', at: 9e15 } } }, turns: 9 })
  await say($, 'Plan the move of the billing service to the new queue')
  expect((await step($, 'medium', 'claude-opus-5-6')).model).toBe('claude-opus-5-6')
  await endOfTurn($)
  for (const k of ['newest:other', 'newest:desktop']) w.store![k] = { opus: { id: 'claude-opus-5-7', at: 9e15 } } // learned by another chat
  await w.clock!.advance(3_700_000)
  await $.turn.start({ text: 'x', turnId: 't2' } as never)
  await w.clock!.advance(10)
  await say($, 'and the second half of that plan')
  expect((await step($, 'medium', 'claude-opus-5-6')).model).toBe('opus')
})

test('a reopened chat goes on with the version it was on', async ($, on) => {
  const w = await boot($, on, { ...NEW, store: {}, turns: 9, ctx: 150_000 })
  await w.clock!.advance(10)
  await say($, 'Plan the move of the billing service to the new queue')
  expect((await step($, 'medium', 'claude-opus-5-6')).model).toBe('claude-opus-5-6')
})

test('a reopened chat that had moved to the new version stays on it', async ($, on) => {
  const w = await boot($, on, { ...NEW, store: {}, turns: 9, ctx: 150_000, saved: { newest: true } })
  await w.clock!.advance(10)
  await say($, 'Plan the move of the billing service to the new queue')
  expect((await step($, 'medium', 'claude-opus-5-6')).model).toBe('opus')
})

test('?opus locks the newest Opus too, and /route off leaves the version in the menu alone', async ($, on) => {
  const w = await boot($, on, { ...NEW, store: {}, turns: 1 })
  await w.clock!.advance(10)
  await say($, '?opus Plan the move of the billing service to the new queue')
  expect((await step($, 'medium', 'claude-opus-5-6')).model).toBe('opus')
  expect(w.kept!.at(-1)).toEqual({ value: { pin: 'opus', newest: true }, lasts: 'transcript' })
  await say($, '?on')
  await $.command.run({ command: 'route', args: 'off' } as never)
  await say($, 'and the second half of that plan')
  expect((await step($, 'medium', 'claude-opus-5-6')).model).toBe('claude-opus-5-6')
})

// ---------- The tour and What's new
const LOG = '# Changelog\n\n## 0.14.1 (2026-01-02)\n- Tabs. Settings has tabs.\n- Fixed: a thing.\n- three\n- four\n- five\n- six\n\n## 0.14.0\n- Older change\n\n## 0.13.0\n- Oldest change\n'
const has = async (ui: { find: (q: never) => Promise<unknown> }, text: RegExp) => !!(await ui.find({ type: 'Text', text } as never))
const tap = async (ui: { press: (t: never) => Promise<unknown>; findAll: (q: never) => Promise<unknown[]> }, key: string) => ui.press({ key: await keyOf(ui, key) } as never)

test('tour: a first install gets it once, by itself, without a list of changes', async ($, on) => {
  const w = await boot($, on, { firstRun: true, store: {}, files: { '*/CHANGELOG.md': LOG } })
  await w.clock!.advance(10)
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  expect(await has(ui, /Welcome to Autopilot/)).toBe(true)
  expect(await cardCount(ui)).toBe(1) // the picture stands in the bar's place
  expect(w.store!.tourSeen).toBeUndefined() // seen only once it is closed
  await tap(ui, 'tour-skip')
  expect([w.store!.tourSeen, w.store!.seenVersion]).toEqual([true, '0.14.1'])
  expect(await cardCount(ui)).toBe(2)
  expect(await has(ui, /What's new in/)).toBe(false)
  await ui.unmount()
})

test('tour, then changes: someone who had Autopilot before this version sees both, one after the other', async ($, on) => {
  const w = await boot($, on, { firstRun: true, store: { addonsSeen: true }, files: { '*/CHANGELOG.md': LOG } })
  await w.clock!.advance(10)
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  expect(await has(ui, /Welcome to Autopilot/)).toBe(true)
  expect(await has(ui, /What's new in/)).toBe(false)
  await tap(ui, 'tour-skip')
  expect(await has(ui, /What's new in Autopilot/)).toBe(true)
  expect(((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).some(x => x.props.alt === 'Autopilot 0.14.1 is installed')).toBe(true)
  expect(await has(ui, /Settings has tabs/)).toBe(true)
  expect(await has(ui, /Older change/)).toBe(false)
  await tap(ui, 'news-ok')
  expect(w.store!.seenVersion).toBe('0.14.1')
  expect(await cardCount(ui)).toBe(2)
  await ui.unmount()
})

test('what is new: after an update it opens once, with every version since the last one', async ($, on) => {
  const w = await boot($, on, { firstRun: true, store: { addonsSeen: true, tourSeen: true, seenVersion: '0.13.0' }, files: { '*/CHANGELOG.md': LOG } })
  await w.clock!.advance(10)
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  expect(await has(ui, /Settings has tabs/)).toBe(true)
  expect([await has(ui, /^five$/), await has(ui, /^six$/), await has(ui, /^Fixed$/)]).toEqual([true, false, false]) // four first, fixes after the rest
  expect(await has(ui, /Older change/)).toBe(false)
  expect((await ui.find({ type: 'Button', key: await keyOf(ui, 'news-ok') } as never))?.props).toMatchObject({ label: 'Continue', variant: 'primary' })
  await tap(ui, 'news-all')
  expect(await has(ui, /Older change/)).toBe(true)
  expect(await has(ui, /^Version 0\.14\.0$/)).toBe(true)
  expect(await has(ui, /Oldest change/)).toBe(true) // the whole history, also what was read before
  await tap(ui, 'news-ok')
  await $.session.start({ source: 'startup', cwd: 'C:\\demo', surface: 'terminal', isInteractive: true } as never)
  await w.clock!.advance(10)
  expect(await has(ui, /What's new in/)).toBe(false)
  await ui.unmount()
})

test('what is new and the tour close here once they were closed in another chat, unless opened by hand', async ($, on) => {
  const w = await boot($, on, { firstRun: true, store: { addonsSeen: true, seenVersion: '0.14.0' }, files: { '*/CHANGELOG.md': LOG } })
  await w.clock!.advance(10)
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  Object.assign(w.store!, { tourSeen: true, seenVersion: '0.14.1' })
  await w.clock!.advance(5000)
  expect(await cardCount(ui)).toBe(2)
  await tap(ui, 'tour-open')
  await w.clock!.advance(5000)
  expect(await has(ui, /Welcome to Autopilot/)).toBe(true)
  await ui.unmount()
})

const glows = async (ui: { findAll: (q: never) => Promise<unknown[]> }) => ((await ui.findAll({ type: 'Svg' } as never)) as { props: { alt?: string } }[]).some(x => x.props.alt === 'Tour finished')
test('tour: Next goes through it, Done ends on the bar with the (?) glowing once, and only finishing it glows', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  const finish = async () => { await tap(ui, 'tour-open'); for (let i = 0; i < 8; i++) await tap(ui, 'tour-next') }
  await tap(ui, 'tour-open')
  await tap(ui, 'tour-next')
  expect([await has(ui, /Your turn/), (await ui.findAll({ type: 'Client' } as never)).length]).toEqual([false, 0])
  await tap(ui, 'tour-next')
  await tap(ui, 'tour-back')
  expect(await has(ui, /2 of 8/)).toBe(true)
  await tap(ui, 'tour-skip')
  expect([await cardCount(ui), await glows(ui)]).toEqual([2, false]) // skipped: no glow
  await tap(ui, 'tour-open')
  for (let i = 0; i < 7; i++) await tap(ui, 'tour-next')
  expect((await ui.find({ type: 'Button', key: await keyOf(ui, 'tour-next') } as never))?.props.label).toBe('Done')
  expect(await glows(ui)).toBe(false)
  await tap(ui, 'tour-next')
  expect([await glows(ui), w.store!.off]).toEqual([true, undefined])
  await w.clock!.advance(5100)
  expect(await glows(ui)).toBe(false)
  await w.clock!.advance(60_000)
  expect(await glows(ui)).toBe(false) // stopped for good
  await finish()
  expect(await glows(ui)).toBe(true) // finished again: it glows again
  await tap(ui, 'tour-open')
  await tap(ui, 'tour-skip')
  expect(await glows(ui)).toBe(false) // opened again while it glowed, then skipped
  await ui.unmount()
})

test('tour: the glow waits until What\'s new is closed and the bar is back', async ($, on) => {
  const w = await boot($, on, { firstRun: true, store: { addonsSeen: true }, files: { '*/CHANGELOG.md': LOG } })
  await w.clock!.advance(10)
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  for (let i = 0; i < 8; i++) await tap(ui, 'tour-next')
  expect(await has(ui, /What's new in/)).toBe(true)
  await w.clock!.advance(20_000)
  await tap(ui, 'news-ok')
  expect(await glows(ui)).toBe(true)
  await w.clock!.advance(5100)
  expect(await glows(ui)).toBe(false)
  await ui.unmount()
})

for (const surface of ['terminal', 'vscode', 'mobile'] as const) test(`tour and changes on ${surface}: every step can be read and left with its buttons`, async ($, on) => {
  await boot($, on, { store: {}, files: { '*/CHANGELOG.md': LOG } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface, ...BAND })
  await tap(ui, 'tour-open')
  for (let i = 1; i <= 8; i++) { expect(await has(ui, new RegExp(`${i} of 8`))).toBe(true); expect(await has(ui, /Your turn/)).toBe(false); await tap(ui, 'tour-next') }
  expect(await has(ui, /of 8/)).toBe(false)
  await tap(ui, 'prefs')
  await openTab(ui, 'tools')
  await tap(ui, 'news-b')
  expect(await has(ui, surface === 'terminal' ? /What's new in Autopilot 0\.14\.1/ : /What's new in Autopilot/)).toBe(true)
  expect(await has(ui, /^three$/)).toBe(true)
  await tap(ui, 'news-tour')
  expect(await has(ui, /1 of 8/)).toBe(true)
  await ui.unmount()
})

test('switched off, neither the tour nor the changes open, and there is no (?)', async ($, on) => {
  const w = await boot($, on, { firstRun: true, store: { off: true }, files: { '*/CHANGELOG.md': LOG } })
  await w.clock!.advance(10)
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  expect([await has(ui, /Welcome to Autopilot/), !!(await ui.find({ type: 'Button', key: 'tour-open' } as never)), w.store!.tourSeen]).toEqual([false, false, undefined])
  await ui.unmount()
})

test('a message waiting for "Shorten this chat?" comes before the tour', async ($, on) => {
  const w = await boot($, on, { firstRun: true, store: { ask: 'on' }, answer: 'NORMAL NEW', ctx: 150_000, history: ['Finish the login page validation messages'] })
  await w.clock!.advance(10)
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', ...BAND })
  await say($, 'Now write a CSV export for the reports screen')
  expect(await ui.find({ type: 'Button', key: await keyOf(ui, 'keep') } as never)).toBeDefined()
  await tap(ui, 'keep')
  expect(await has(ui, /Welcome to Autopilot/)).toBe(true)
  await ui.unmount()
})

// ---------- Settings on the desktop: a card that rises out of the bar and sinks back into it
type Sel = { props: { value?: string; options: { value: string; label: string }[] } }
type Drawn = { type?: string; key?: string; props?: Record<string, unknown>; children?: unknown[] }
const desktop = ($: Engine, bodyColumns = 120) => $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'AbovePrompt', props: { ...(BAND.props as object), bodyColumns } as never })
type Bar = Awaited<ReturnType<typeof desktop>>
const BAR = 6.75 // how tall the bar is here, in rows
const measured = (ui: Bar, rows = BAR) => ui.resize({ in: 'size', columns: 0, rows: rows * 40 } as never)
const box = async (ui: Bar, key: string) => ((await ui.find({ key } as never)) as { props?: Record<string, unknown> } | undefined)?.props
const height = async (ui: Bar) => ((await ui.drawn({ in: 'grow' } as never)) as unknown as Drawn).props!.height as number
// Where things are: the bar alone, on the way, or Settings alone.
const where = async (ui: Bar) => `${(await box(ui, 'bar')) ? 'bar' : ''}${(await box(ui, 'sheet')) ? '+card' : ''}`
// Lets the real program run, and gives back every height it drew.
const ride = async (ui: Bar, most = 4000) => {
  const all = [await height(ui)]
  for (let i = 0; i < most && (await where(ui)) === 'bar+card'; i++) { await ui.advance(16); if (await where(ui)) all.push(await height(ui)) }
  return all
}

test('desktop Settings: the card rises out of the bar over its cards and sinks back into it, the bar growing with it, never past the end and never jumping', async ($, on) => {
  await boot($, on, { store: {} })
  const ui = await desktop($)
  await measured(ui)
  expect(await where(ui)).toBe('bar')
  await tap(ui, 'prefs')
  expect([await where(ui), await height(ui), await cardCount(ui)]).toEqual(['bar+card', BAR, 2]) // both are drawn, and the bar is exactly as tall as it was
  const up = await ride(ui)
  expect([await where(ui), up.at(-1), up.length > 5]).toEqual(['+card', TALL, true])
  expect(up.every((h, i) => !i || (h >= up[i - 1]! && h <= TALL))).toBe(true)
  expect([(await box(ui, 'sheet'))!.minHeight, (await box(ui, 'lift'))!.position]).toEqual([TALL, undefined]) // landed, it stands in the bar's place at that same height
  await tap(ui, 'prefs-done')
  expect([await where(ui), await height(ui)]).toEqual(['bar+card', TALL])
  const down = await ride(ui)
  expect([await where(ui), down.at(-1), await cardCount(ui)]).toEqual(['bar', BAR, 2])
  expect(down.every((h, i) => !i || (h <= down[i - 1]! && h >= BAR))).toBe(true)
  await ui.unmount()
})

test('desktop Settings: Done pressed halfway turns it round from where it is, and what waits for it to close runs once, after it is back', async ($, on) => {
  await boot($, on, { store: {} })
  const ui = await desktop($)
  await measured(ui)
  await tap(ui, 'prefs')
  let h = await height(ui)
  for (let i = 0; i < 4000 && h < 11; i++) { await ui.advance(16); h = await height(ui) }
  expect([h >= 11, h < TALL, await where(ui)]).toEqual([true, true, 'bar+card'])
  await tap(ui, 'prefs-done')
  const back = await ride(ui)
  expect([back[0]! >= h - 0.5, Math.max(...back) < TALL, back.at(-1), await where(ui)]).toEqual([true, true, BAR, 'bar'])
  await tap(ui, 'prefs')
  await ride(ui)
  await openTab(ui, 'tools')
  await tap(ui, 'news-b')
  expect(await ui.find({ key: 'news' } as never)).toBeUndefined() // Settings goes back into the bar first
  await ride(ui)
  expect([await where(ui), !!(await ui.find({ key: 'news' } as never))]).toEqual(['', true])
  await ui.unmount()
})

test('desktop Settings: with less motion asked for it is there at once; if its height is never heard from it opens anyway; before the bar is measured it opens without moving', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const plain = await desktop($)
  await tap(plain, 'prefs')
  expect(await where(plain)).toBe('+card')
  await tap(plain, 'prefs-done')
  expect(await where(plain)).toBe('bar')
  await measured(plain)
  await tap(plain, 'prefs')
  expect(await where(plain)).toBe('bar+card')
  await w.clock!.advance(1_300) // the program never answered
  expect(await where(plain)).toBe('+card')
  await tap(plain, 'prefs-done')
  await w.clock!.advance(1_300)
  expect(await where(plain)).toBe('bar')
  await plain.setMotionReduced(true)
  await tap(plain, 'prefs')
  expect([await where(plain), await height(plain)]).toEqual(['+card', TALL])
  await plain.unmount()
})

test('desktop Settings: the bar tells its height again when the mod has another one, as after /clear', async ($, on) => {
  await boot($, on, { store: {} })
  const ui = await desktop($)
  const known = async () => ((await box(ui, 'size'))!.props as { known: number }).known
  await measured(ui)
  expect(await known()).toBe(BAR)
  await ui.post({ rows: 3 } as never, { in: 'size' } as never)
  expect(await known()).toBe(BAR)
  await ui.unmount()
})

test('desktop Settings: a bar measured anew mid-way does not move the card, and switched off everywhere the bar shrinks to its switch', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await desktop($)
  await measured(ui)
  await tap(ui, 'prefs')
  await ride(ui)
  await flip(ui, 'p-all')
  expect([w.store!.off, await where(ui)]).toEqual([true, '+card'])
  await tap(ui, 'prefs-done')
  const lifted = await box(ui, 'lift')
  await measured(ui, 1.2)
  expect((await box(ui, 'lift'))!.bottom).toBe(lifted!.bottom)
  const down = await ride(ui)
  expect([down.at(-1), await where(ui), await word(ui, 'power'), await cardCount(ui)]).toEqual([1.2, 'bar', 'Autopilot · off in all chats', 0])
  await flip(ui, 'power')
  expect([w.store!.off, await cardCount(ui)]).toEqual([false, 2])
  await ui.unmount()
})

test('desktop Settings: every section opens from the sidebar, a switch and a menu save, and reset puts them back', async ($, on) => {
  const w = await boot($, on, { store: { longAt: 100_000 } })
  const ui = await desktop($)
  await tap(ui, 'prefs')
  const pick = async (key: string) => ((await ui.find({ type: 'Select', key } as never)) as unknown as Sel).props
  for (const [key, holds] of [['save', /^Lean code$/], ['swarm', /^Swarm big jobs$/], ['help', /^Warn before a usage limit$/], ['tools', /^Check what uses tokens$/], ['long', /^How to shorten a chat$/]] as const) {
    expect([key, await has(ui, holds)]).toEqual([key, false])
    await openTab(ui, key)
    expect([key, await has(ui, holds)]).toEqual([key, true])
  }
  expect((await pick('longAt')).options.map(o => o.label)).toEqual(['Sooner (70k)', 'Normal (100k)', 'Later (150k)', 'Never'])
  expect((await pick('longAt')).value).toBe('100000')
  await ui.select({ key: 'longAt', value: '0' } as never)
  expect([w.store!.longAt, (await pick('longAt')).value]).toEqual([0, '0'])
  await flip(ui, 'p-ask')
  expect(w.store!.ask).toBe('on')
  await openTab(ui, 'main')
  await ui.select({ key: 'max', value: 'high' } as never)
  expect([w.store!.maxEffort, (await pick('max')).value]).toEqual(['high', 'high'])
  await tap(ui, 'reset-b')
  expect(w.store).toMatchObject({ ask: 'off', longAt: 100_000, maxEffort: 'xhigh' })
  await ui.unmount()
})

test('desktop Settings: past chats are read only for the page that shows them, and nothing is drawn again on the clock while it is open', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await desktop($)
  const cards = (await ui.findAll({ type: 'Svg' } as never)) as unknown as { props: { width?: number; height?: number } }[]
  expect(cards.filter(c => (c.props.width ?? 0) > 200).map(c => [c.props.width, c.props.height])).toEqual([[361, 72], [361, 72]]) // room is kept while they load
  await tap(ui, 'prefs')
  const before = JSON.stringify(await ui.drawn())
  await w.clock!.advance(20_000)
  expect([JSON.stringify(await ui.drawn()) === before, w.compared]).toEqual([true, undefined])
  for (const tab of ['compare', 'main', 'compare']) await openTab(ui, tab)
  expect(w.compared).toBe(1)
  await ui.unmount()
})

test('desktop Settings: its switches are plain buttons that say their state, no page of its own for each, and only the pressed one slides', async ($, on) => {
  await boot($, on, { store: {} })
  const ui = await desktop($)
  await tap(ui, 'prefs')
  for (const { key } of SECTIONS) {
    await openTab(ui, key)
    expect([key, ((await ui.findAll({ type: 'Client' } as never)) as { key?: string }[]).map(c => c.key)]).toEqual([key, ['grow']])
  }
  await openTab(ui, 'save')
  const names = async () => ((await ui.findAll({ type: 'Button' } as never)) as unknown as { key?: string; props: { label?: string } }[]).filter(b => /-hit(~\d+)?$/.test(b.key ?? '')).map(b => b.props.label ?? '')
  const were = await names()
  expect([were.length > 3, were.every(n => /^.+: (On|Off)$/.test(n))]).toEqual([true, true])
  await flip(ui, 'p-lean')
  const now = await names()
  expect(now.filter((n, i) => n !== were[i])).toEqual(['Lean code: Off'])
  const moving = ((await ui.findAll({ type: 'Svg' } as never)) as unknown as { props: { source?: string } }[]).filter(x => x.props.source?.includes('animation:k'))
  expect([moving.length, await where(ui)]).toEqual([1, '+card'])
  await ui.unmount()
})

test('desktop Settings: narrow, the sidebar is icons only, each still named for a screen reader', async ($, on) => {
  const w = await boot($, on, { store: {} })
  const ui = await desktop($, 44)
  await tap(ui, 'prefs')
  expect([await has(ui, /^Autopilot Settings$/), await has(ui, /^Swarms$/)]).toEqual([true, false])
  expect(((await ui.find({ type: 'Button', key: await keyOf(ui, 'tab-swarm') } as never)) as unknown as { props: { label?: string } }).props.label).toBe('Swarms')
  await flip(ui, 'p-all')
  expect(w.store!.off).toBe(true)
  await flip(ui, 'p-all')
  expect(w.store!.off).toBe(false)
  await ui.unmount()
})

test('desktop Settings: Clean shows its findings on its page while Settings is open, and in the bar after it', async ($, on) => {
  await boot($, on, { store: {}, cleanOut: { scan: { items: [{ id: 'plugin:x', kind: 'plugin', name: 'Old plugin', reason: 'not used', tokens: 900, pick: true }], notes: [], names: [], claudeMd: '' } } })
  const ui = await desktop($)
  await tap(ui, 'prefs')
  await openTab(ui, 'tools')
  await tap(ui, 'clean-b')
  const found = async () => (await ui.findAll({ type: 'Text', text: /^Old plugin/ } as never)).length
  expect(await found()).toBe(1)
  await tap(ui, 'prefs-done')
  expect([await where(ui), await found()]).toEqual(['bar', 1])
  await ui.unmount()
})

// ---------- Notices about other chats
const NOON = Date.parse('2026-10-19T02:00:00Z')
const other = (id: string, state: string, sec = 5) => ({ sessionId: `local_${id}`, title: `Chat ${id}`, cwd: `C:\\Work\\${id}`, state, lastActivityAt: new Date(NOON - sec * 1000).toISOString(), group: null, link: `claude://claude.ai/epitaxy/local_${id}` })
const inStack = async (ui: Bar) => ((await ui.findAll({ type: 'Button', in: 'chats' } as never)) as { key?: string }[]).map(b => b.key).filter(k => k?.startsWith('open-')).map(k => k!.slice(11))
const cardsOf = async (ui: Bar) => (((await ui.drawn({ in: 'chats' } as never)) as unknown as Drawn).children as Drawn[]).filter(c => String(c?.props?.key).startsWith('local_'))
const stackTall = async (ui: Bar) => ((await ui.drawn({ in: 'chats' } as never)) as unknown as Drawn).props!.height as number
// The real program moves on the real clock.
const settle = async (ui: Bar) => { let was = -9, same = 0; for (let i = 0; i < 9000 && same < 400; i++) { await ui.advance(16); const h = await stackTall(ui); same = h === was ? same + 1 : 0; was = h } return was }

test('other chats: one that finished or needs an answer shows above the bar, fans out under the pointer and folds back', SLOW, async ($, on) => {
  await boot($, on, { chats: [other('a', 'unread', 30), other('b', 'needs_input', 10), other('c', 'failed', 20), other('d', 'working')] })
  const ui = await desktop($)
  const low = await settle(ui)
  expect(await inStack(ui)).toEqual(['b']) // the newest in front; the two behind it show an edge and nothing to press
  const folded = await cardsOf(ui)
  expect([folded.map(c => c.props!.key), folded.map(c => c.props!.left)]).toEqual([['local_a', 'local_c', 'local_b'], [2.4, 1.2, 0]])
  await ui.pointer({ type: 'enter', x: 5, y: 2, in: 'chats' } as never)
  await ui.advance(150)
  const high = await settle(ui)
  expect([high > low, (await inStack(ui)).sort()]).toEqual([true, ['a', 'b', 'c']])
  const front = (cards: Drawn[]) => cards.find(c => c.props!.key === 'local_b')!.props!
  expect([front(await cardsOf(ui)).bottom, front(await cardsOf(ui)).height]).toEqual([front(folded).bottom, front(folded).height]) // the front card has not moved
  await ui.pointer({ type: 'leave', x: 5, y: 2, in: 'chats' } as never)
  await ui.advance(250)
  expect([await settle(ui), await inStack(ui)]).toEqual([low, ['b']])
  await ui.unmount()
})

test('other chats: Dismiss closes one in every chat, Open hands the app its link, and Clear all empties the stack', SLOW, async ($, on) => {
  const w = await boot($, on, { chats: [other('a', 'unread', 30), other('b', 'needs_input', 10), other('c', 'unread', 20)] })
  const ui = await desktop($)
  await ui.press({ key: 'hide-local_b', in: 'chats' } as never)
  await settle(ui)
  expect([await inStack(ui), Object.keys(w.store!.chatsClosed as object)]).toEqual([['c'], ['local_b']])
  await ui.press({ key: 'open-local_c', in: 'chats' } as never)
  await settle(ui)
  expect([w.runs!.filter(r => r.includes('epitaxy')), await inStack(ui)]).toEqual([[`${w.runs!.find(r => r.includes('epitaxy'))!.split(' claude:')[0]} claude://claude.ai/epitaxy/local_c`], ['a']])
  await ui.post({ hide: ['local_a'] } as never, { in: 'chats' } as never)
  await w.clock!.advance(6_000)
  expect(await box(ui, 'chats-box')).toBeUndefined() // folded away, then gone; the next readings leave it so
  w.chats = [other('b', 'working')]
  await w.clock!.advance(5_000)
  w.chats = [other('b', 'unread', 0)]
  await w.clock!.advance(5_000)
  await settle(ui)
  expect(await inStack(ui)).toEqual(['b']) // it went on and finished: a new notice
  await ui.unmount()
})

test('other chats: one alone has Clear all under the pointer too', SLOW, async ($, on) => {
  const w = await boot($, on, { chats: [other('a', 'needs_input', 30)] })
  const ui = await desktop($)
  const low = await settle(ui)
  const words = async (text: string) => ((await ui.findAll({ type: 'Text', text, in: 'chats' } as never)) as unknown[]).length
  expect(await words('1 chat')).toBe(0)
  await ui.pointer({ type: 'enter', x: 5, y: 2, in: 'chats' } as never)
  await ui.advance(150)
  const high = await settle(ui)
  expect([high > low, await words('1 chat')]).toEqual([true, 1])
  await ui.press({ key: 'clear', in: 'chats' } as never)
  await settle(ui)
  await w.clock!.advance(6_000)
  expect([Object.keys(w.store!.chatsClosed as object), await box(ui, 'chats-box')]).toEqual([['local_a'], undefined])
  await ui.unmount()
})

test('other chats: a closed notice stays closed when the chat it is about reads the list, which leaves that chat out', SLOW, async ($, on) => {
  const closed = { local_a: { kind: 'needs', at: NOON - 30_000 } }
  const w = await boot($, on, { store: { chatsClosed: closed }, chats: [other('b', 'idle')] }) // this chat is a
  const ui = await desktop($)
  await w.clock!.advance(20_000)
  expect(w.store!.chatsClosed).toEqual(closed)
  w.chats = [other('a', 'needs_input', 30)] // what another chat is told
  await w.clock!.advance(10_000)
  expect(await box(ui, 'chats-box')).toBeUndefined()
  await ui.unmount()
})

test('other chats: a press anywhere on a card opens its chat, and Open alone has a fill behind it', SLOW, async ($, on) => {
  const w = await boot($, on, { chats: [other('a', 'unread', 30)] })
  const ui = await desktop($)
  const tall = await settle(ui)
  const [card] = await cardsOf(ui)
  const acts = (card!.children as Drawn[]).find(c => c?.props?.key === 'acts')!
  const [open, hide] = (acts.children as Drawn[]).filter(Boolean).map(b => ((b.children as Drawn[])[0]!.props ?? {}) as { backgroundColor?: string })
  expect([!!open!.backgroundColor, hide!.backgroundColor]).toEqual([true, undefined])
  // Near the card's left end, far from its buttons: the badge and the words.
  const y = tall + 1 - (card!.props!.bottom as number) - (card!.props!.height as number) / 2
  for (const type of ['down', 'up']) await ui.pointer({ type, x: 8, y: Math.floor(y), fine: { x: 8, y }, button: 'left', in: 'chats' } as never)
  await settle(ui)
  await w.clock!.advance(6_000) // folded away, then gone
  expect([w.runs!.filter(r => r.includes('epitaxy')).length, await box(ui, 'chats-box')]).toEqual([1, undefined])
  await ui.unmount()
})

test('other chats: nothing without the Claude app, with the setting off or with Autopilot off', SLOW, async ($, on) => {
  const w = await boot($, on, {})
  const ui = await desktop($)
  await w.clock!.advance(600_000)
  const asked = w.chatCalls!
  expect([await box(ui, 'chats-box'), await box(ui, 'bell'), asked]).toEqual([undefined, undefined, 7]) // no such list here: asked less and less, then left alone
  w.chats = [other('a', 'unread')]
  w.store!.chats = 'off'
  await w.clock!.advance(600_000)
  expect([await box(ui, 'chats-box'), w.chatCalls]).toEqual([undefined, asked])
  delete w.store!.chats
  w.chats = [{ ...other('a', 'unread'), lastActivityAt: new Date(NOON + 1_200_000).toISOString() }]
  await w.clock!.advance(5_000)
  expect(!!(await box(ui, 'chats-box'))).toBe(true)
  await flip(ui, 'power')
  expect(await box(ui, 'chats-box')).toBeUndefined()
  await ui.unmount()
})

test('other chats: a chat that starts before the app has joined it still gets its notices, seconds later', SLOW, async ($, on) => {
  const w = await boot($, on, {})
  const ui = await desktop($)
  w.chats = [other('a', 'needs_input')]
  await w.clock!.advance(10_000)
  expect([!!(await box(ui, 'chats-box')), !!(await box(ui, 'bell'))]).toEqual([true, true])
  await ui.unmount()
})

test('other chats: the bell counts them, puts them away behind the bar in every chat and brings them back, on the full and the minimized bar', SLOW, async ($, on) => {
  const w = await boot($, on, { chats: [other('a', 'unread', 90), other('b', 'needs_input', 80)] })
  const ui = await desktop($)
  const says = () => word(ui, 'bell')
  const framed = async () => [!!(await box(ui, 'chats-box')), !!(await box(ui, 'page')), !!(await box(ui, 'box-1'))]
  for (const mini of [false, true]) {
    if (mini) await tap(ui, 'mini')
    expect([await says(), await framed()]).toEqual(['Hide notifications (2 waiting)', [true, true, true]])
    await tap(ui, 'bell')
    expect([await says(), await inStack(ui), w.store!.chatsTucked]).toEqual(['Show notifications (2 waiting)', [], true])
    await w.clock!.advance(6_000)
    expect(await framed()).toEqual([false, false, false]) // nothing of them is left: the app's own box is back
    await tap(ui, 'bell')
    await settle(ui)
    expect([await says(), await inStack(ui), w.store!.chatsTucked]).toEqual(['Hide notifications (2 waiting)', ['b'], false])
  }
  w.store!.chatsTucked = true // pressed in another chat
  await w.clock!.advance(6_000)
  expect(await framed()).toEqual([false, false, false])
  w.chats = []
  await w.clock!.advance(5_000)
  expect(await says()).toBe('Turn notifications on (none waiting)')
  await ui.unmount()
})

test('other chats: with none waiting the bell still turns the notices off and on, for the ones to come', SLOW, async ($, on) => {
  const w = await boot($, on, { chats: [] })
  const ui = await desktop($)
  const crossed = async () => ((await ui.findAll({ type: 'Svg' } as never)) as { props: { source?: string } }[]).some(x => x.props.source?.includes('M7.6 7.6l12.8 13'))
  const now = async () => [await word(ui, 'bell'), await crossed(), !!(await box(ui, 'chats-box'))] // what it says, crossed out, notices up
  for (const mini of [false, true]) {
    if (mini) await tap(ui, 'mini')
    expect(await now()).toEqual(['Turn notifications off (none waiting)', false, false])
    await tap(ui, 'bell')
    expect([...(await now()), w.store!.chatsTucked]).toEqual(['Turn notifications on (none waiting)', true, false, true])
    await w.clock!.advance(6_000)
    expect(await now()).toEqual(['Turn notifications on (none waiting)', true, false]) // it stays off
    if (!mini) await tap(ui, 'bell')
  }
  w.chats = [other('a', 'unread', 0)] // one comes while they are off: counted, not shown
  await w.clock!.advance(6_000)
  expect(await now()).toEqual(['Show notifications (1 waiting)', true, false])
  await tap(ui, 'bell')
  expect(await now()).toEqual(['Hide notifications (1 waiting)', false, true])
  await ui.unmount()
})

test('other chats: in a small window the bell takes its room from the effort button, and only there', async ($, on) => {
  await boot($, on, { chats: [other('a', 'needs_input', 80)] })
  for (const [columns, says, gap] of [[50, 'Effort: Extra high', 0], [76, 'Max effort: Extra high', 2]] as const) {
    const ui = await desktop($, columns)
    expect([await word(ui, 'gear'), (await box(ui, 'right'))!.gap]).toEqual([says, gap])
    await ui.unmount()
  }
})

test('other chats: pressed twice quickly, the bell turns the cards round halfway, each drawn once', SLOW, async ($, on) => {
  await boot($, on, { chats: [other('a', 'unread', 90), other('b', 'needs_input', 80)] })
  const ui = await desktop($)
  const low = await settle(ui)
  await tap(ui, 'bell')
  let h = low
  for (let i = 0; i < 4000 && h > low * 0.6; i++) { await ui.advance(16); h = await stackTall(ui) }
  await tap(ui, 'bell')
  expect((await cardsOf(ui)).map(c => c.props!.key)).toEqual(['local_a', 'local_b'])
  expect([await settle(ui), await inStack(ui)]).toEqual([low, ['b']])
  await ui.unmount()
})

test('other chats: opening Settings sends the notices behind the bar, and Done brings them back', SLOW, async ($, on) => {
  await boot($, on, { chats: [other('a', 'needs_input', 80)] })
  const ui = await desktop($)
  await measured(ui)
  await settle(ui)
  await tap(ui, 'prefs')
  await ride(ui)
  expect([await where(ui), await inStack(ui)]).toEqual(['+card', []])
  await tap(ui, 'prefs-done')
  await ride(ui)
  await settle(ui)
  expect([await where(ui), await inStack(ui)]).toEqual(['bar', ['a']])
  await ui.unmount()
})

// ---------- Unsent drafts in other chats
const draft = (text: string, sec = 60, more: object = {}) => ({ text, at: NOON - sec * 1000, ...more })
const cardKeys = async (ui: Bar) => (((await ui.drawn({ in: 'chats' } as never)) as unknown as Drawn).children as Drawn[]).map(c => String(c?.props?.key)).filter(k => /^(draft:)?local_/.test(k))

test('drafts: the pencil shows only while another chat holds one, and its list opens in full, above the notices', SLOW, async ($, on) => {
  const w = await boot($, on, { chats: [other('a', 'idle'), other('b', 'needs_input', 10), other('c', 'working')], store: { 'draft:local_a': draft('Make the lunch section smaller', 90), 'draft:local_c': draft('Also check the Downloads folder', 30), 'draft:local_gone': draft('x', 5) } })
  const ui = await desktop($)
  await settle(ui)
  expect([await word(ui, 'pencil'), await word(ui, 'bell'), await cardKeys(ui)]).toEqual(['Show your unsent drafts (2)', 'Hide notifications (1 waiting)', ['local_b']]) // no notice comes up for a draft
  await tap(ui, 'pencil')
  await settle(ui)
  const words = async (text: string) => ((await ui.findAll({ type: 'Text', text, in: 'chats' } as never)) as unknown[]).length
  expect([await word(ui, 'pencil'), await word(ui, 'bell'), await cardKeys(ui)]).toEqual(['Hide your unsent drafts (2)', 'Hide notifications (1 waiting)', ['draft:local_a', 'draft:local_c', 'local_b']]) // fanned out without the pointer, the notice stays
  expect([await words('1 chat · 2 drafts'), await words('Continue'), ((await ui.find({ key: 'clear', in: 'chats' } as never)) as any)?.props?.label, !!(await ui.find({ key: 'hide-draft:local_c', in: 'chats' } as never))]).toEqual([1, 2, 'Clear notifications', false])
  await tap(ui, 'bell') // the bell puts the notices away and leaves the drafts
  await settle(ui)
  expect([await cardKeys(ui), w.store!.chatsTucked, await word(ui, 'pencil')]).toEqual([['draft:local_a', 'draft:local_c'], true, 'Hide your unsent drafts (2)'])
  expect([await words('2 drafts'), !!(await ui.find({ key: 'clear', in: 'chats' } as never))]).toEqual([1, false])
  await tap(ui, 'bell')
  await tap(ui, 'pencil')
  await settle(ui)
  expect(await cardKeys(ui)).toEqual(['local_b'])
  await tap(ui, 'mini')
  expect(await word(ui, 'pencil')).toBe('Show your unsent drafts (2)')
  delete w.store!['draft:local_a']
  delete w.store!['draft:local_c']
  await w.clock!.advance(5_000)
  expect(await box(ui, 'pencil')).toBeUndefined()
  await ui.unmount()
})

test('drafts: Continue opens the chat and keeps the draft listed, until it is sent', SLOW, async ($, on) => {
  const w = await boot($, on, { chats: [other('a', 'idle'), other('c', 'idle')], store: { 'draft:local_a': draft('One', 90), 'draft:local_c': draft('Two', 30) } })
  const ui = await desktop($)
  await tap(ui, 'pencil')
  await settle(ui)
  await ui.press({ key: 'open-draft:local_c', in: 'chats' } as never)
  await w.clock!.advance(6_000)
  expect([w.runs!.filter(r => r.endsWith(' claude://claude.ai/epitaxy/local_c')).length, await box(ui, 'chats-box'), await word(ui, 'pencil')]).toEqual([1, undefined, 'Show your unsent drafts (2)'])
  delete w.store!['draft:local_a']
  delete w.store!['draft:local_c']
  await w.clock!.advance(6_000)
  expect([await box(ui, 'pencil'), await box(ui, 'chats-box')]).toEqual([undefined, undefined])
  await ui.unmount()
})

test("drafts: a chat writes down its own first words while they stand in the box, and drops them once they are sent", async ($, on) => {
  let typed = '', reads = 0
  on('prompt.read', () => (reads++, { value: { text: typed, cursor: typed.length } }) as never)
  on('env.get', (_$, e) => ({ value: (e as { name?: string }).name === 'CLAUDE_CODE_HOST_SESSION_ID' ? 'local_me' : undefined }) as never)
  const w = await boot($, on, { chats: [other('a', 'idle')], store: { 'draft:local_me': draft('left by an earlier run') } })
  const hint = async (isDraft: boolean) => { const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'PromptHint', props: { isDraft, isWorking: false, hint: '' } } as never); await w.clock!.advance(400); return ui }
  const kept = () => w.store!['draft:local_me'] as { text: string; hid?: boolean } | undefined
  let box1 = await hint(false)
  expect(kept()).toBeUndefined()
  await box1.unmount()
  typed = 'Make the   lunch\nsection'
  box1 = await hint(true)
  expect(kept()!.text).toBe('Make the lunch section')
  typed += ' smaller'
  await w.clock!.advance(1_600)
  expect(kept()!.text).toBe('Make the lunch section smaller')
  w.store!['draft:local_me'] = { ...kept(), hid: true } // the cross in another chat: the same words do not list it again
  await w.clock!.advance(5_000)
  expect(kept()!.hid).toBe(true)
  typed = '' // another chat is on screen: the box does not answer, and the draft stays
  await w.clock!.advance(20_000)
  const asked = reads
  await w.clock!.advance(60_000)
  expect([kept()!.text, reads]).toEqual(['Make the lunch section smaller', asked]) // and it is no longer asked
  await box1.unmount()
  box1 = await hint(false) // back in the chat, and sent
  expect(kept()).toBeUndefined()
  await box1.unmount()
})

test('drafts: none are written down with the setting off or without the Claude app', async ($, on) => {
  let id: string | undefined = 'local_me'
  on('prompt.read', () => ({ value: { text: 'Hello', cursor: 5 } }) as never)
  on('env.get', () => ({ value: id }) as never)
  const w = await boot($, on, { chats: [], store: { chats: 'off' } })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'PromptHint', props: { isDraft: true, isWorking: false, hint: '' } } as never)
  await w.clock!.advance(5_000)
  delete w.store!.chats
  id = undefined
  await w.clock!.advance(5_000)
  expect(Object.keys(w.store!).filter(k => k.startsWith('draft:'))).toEqual([])
  await ui.unmount()
})

test('drafts: in a small window the pencil and the bell fit beside the shorter effort button', async ($, on) => {
  await boot($, on, { chats: [other('a', 'idle')], store: { 'draft:local_a': draft('One') } })
  for (const [columns, says] of [[64, 'Effort: Extra high'], [76, 'Max effort: Extra high']] as const) {
    const ui = await desktop($, columns)
    expect(await word(ui, 'gear')).toBe(says)
    await ui.unmount()
  }
})

test('other chats: the phone gets a plain card', SLOW, async ($, on) => {
  await boot($, on, { chats: ['a', 'b', 'c', 'd'].map((id, k) => other(id, 'unread', k + 1)) })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'mobile', component: 'AbovePrompt', props: BAND.props } as never) as unknown as Bar
  expect(((await ui.findAll({ type: 'Text', text: /finished/ } as never)) as unknown[]).length).toBe(3)
  await ui.press({ key: 'chats-hide' } as never)
  expect(await ui.find({ key: 'chats' } as never)).toBeUndefined()
  await ui.unmount()
})
