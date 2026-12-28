// Pure rules of Autopilot: no `$`, so every one is unit-tested and costs zero tokens.

export type Tier = 'TRIVIAL' | 'NORMAL' | 'HARD' | 'HEAVY'
export type Effort = 'low' | 'medium' | 'high' | 'xhigh'
export type Family = 'haiku' | 'sonnet' | 'opus' | 'fable' // fable: only when the person locks it (?fable), never picked by the check
export type Route = { family: Family; effort: Effort; tier: Tier; reason: string; escalated?: boolean }

// Claude Code's own short names, not versions: each one means the newest model that build knows, so a new release needs no Autopilot update.
export const MODELS = { sonnet: 'sonnet', opus: 'opus', haiku: 'haiku', fable: 'fable' }
export const familyOf = (id?: string) => /sonnet|opus|haiku|fable/i.exec(id ?? '')?.[0].toLowerCase() as Family | undefined
// The model to send for a pick: the short name (the newest version Claude Code knows), or the version in the app's own menu when that is
// the newer one. The desktop app always hands over an exact version, so without `newest` (the version the short name stands for, given
// when a chat may move) an old menu choice would hold a chat back. A "[1m]" version keeps its bigger chat size. A full id set in the
// store ("models") is a deliberate pin and always wins.
export const modelFor = (want: string, session?: string, newest?: string) => {
  if (want.includes('-') || !session || familyOf(session) !== familyOf(want)) return want
  const a = familyOf(newest) === familyOf(session) ? versionOf(newest) : undefined, b = versionOf(session)
  return a && b && !session.includes('[') && newer(a, b) ? want : session
}
// "claude-opus-5-6" -> "5.6"; a short name has none.
export const versionOf = (id?: string) => / ([\d.]+)$/.exec(modelName(id))?.[1]
export const TIERS: readonly Tier[] = ['TRIVIAL', 'NORMAL', 'HARD', 'HEAVY']

const TABLE: Record<Tier, [Family, Effort, string]> = {
  TRIVIAL: ['sonnet', 'low', 'quick task'],
  NORMAL: ['sonnet', 'medium', 'normal task'],
  HARD: ['opus', 'high', 'hard task'],
  HEAVY: ['opus', 'xhigh', 'heavy task'],
}

export const routeFor = (tier: Tier, why?: string): Route => {
  const [family, effort, reason] = TABLE[tier]
  return { family, effort, tier, reason: why ?? reason }
}

export const EFFORTS = ['low', 'medium', 'high', 'xhigh'] as const
// max is always capped to xhigh; the Settings ceiling (if set) caps further.
export const capEffort = <E>(effort: E, ceiling?: string): E | 'xhigh' => {
  const e = effort === 'max' ? 'xhigh' : effort
  const i = EFFORTS.indexOf(e as never), c = EFFORTS.indexOf(ceiling as never)
  return i >= 0 && c >= 0 && i > c ? (EFFORTS[c] as E) : e
}

// "+opus fix this": the app runs a message that starts with "!" as a shell command, so the overrides start with "+" ("!" still works in the terminal's print mode).
export const parsePrefix = (text: string): { text: string; force?: '!opus' | '!sonnet' | '!high' | '!extra' } => {
  const m = /^\s*[+!](opus|sonnet|high|extra)\b\s*/i.exec(text)
  return m ? { text: text.slice(m[0].length), force: `!${m[1]!.toLowerCase()}` as never } : { text }
}

export const forced = (force: string, base: Route): Route =>
  force === '!opus' ? { family: 'opus', effort: 'high', tier: 'HARD', reason: 'you asked: +opus' }
  : force === '!sonnet' ? { family: 'sonnet', effort: 'medium', tier: 'NORMAL', reason: 'you asked: +sonnet' }
  : force === '!extra' ? { family: 'opus', effort: 'xhigh', tier: 'HEAVY', reason: 'you asked: +extra' }
  : { ...base, effort: 'high', reason: 'you asked: +high' }

// "?fable" locks a model in this chat, "?fable plan my launch" locks it and sends the rest, "?on" goes back to Autopilot; "?model" alone explains them.
// Only these exact words count, so "?what is this" is a normal message, and so is "?on the way home" while nothing is locked.
export type LockAsk = { do: 'lock'; family: Family; text: string } | { do: 'unlock' | 'help'; text: string }
export const parseLock = (body: string, locked = false): LockAsk | undefined => {
  if (/^\s*\?model\s*$/i.test(body)) return { do: 'help', text: '' }
  const m = /^\s*\?(?:model\s+)?(fable|opus|sonnet|haiku|on)(?=\s|$)\s*/i.exec(body)
  if (!m) return undefined
  const word = m[1]!.toLowerCase(), text = body.slice(m[0].length).trimEnd()
  if (word === 'on') return text && !locked ? undefined : { do: 'unlock', text }
  return { do: 'lock', family: word as Family, text }
}

export const parseTier = (answer: string): Tier | undefined => {
  const up = answer.toUpperCase()
  return TIERS.find(t => up.includes(t))
}

// Haiku names a model and an effort ("OPUS MEDIUM"): any pairing, so both models get every effort.
// An old-style tier word ("HARD") still works.
export const parseRoute = (answer: string): Route | undefined => {
  const up = answer.toUpperCase()
  // Haiku only routes; a stray HAIKU answer gets Sonnet's lowest rung, so main replies stay on Sonnet or Opus.
  if (up.includes('HAIKU')) return { family: 'sonnet', effort: 'low', tier: 'TRIVIAL', reason: 'quick task' }
  const family: Family | undefined = up.includes('OPUS') ? 'opus' : up.includes('SONNET') ? 'sonnet' : undefined
  // Any effort on either model, low to xhigh; the Max effort setting caps it when the route is set.
  const effort = [...EFFORTS].reverse().find(e => up.includes(e.toUpperCase())) // xhigh before high
  if (!family || !effort) { const t = parseTier(answer); return t && routeFor(t) }
  const tier = TIERS[EFFORTS.indexOf(effort)]!
  return { family, effort, tier, reason: TABLE[tier][2] }
}

// A reply that only carries the last task on ("yes", "ok do it", "go on"): not a new task.
// Words, not length, so a short request like "fix the auth bug" still counts as a task.
const GO_ON = new Set('yes yeah yep yup y ok okay k sure go on ahead do it continue carry proceed next thanks thank you ty great nice perfect cool sounds looks good lgtm please pls and that fine alright right'.split(' '))
export const isFollowUp = (text: string) => {
  const words = text.toLowerCase().replace(/'/g, '').replace(/[^a-z]+/g, ' ').trim().split(' ').filter(Boolean)
  return words.every(w => GO_ON.has(w))
}
// The prompt names a file the app attached as text ("[Image: source: C:\…png]", "@notes.md", a pasted Windows, macOS or Linux path):
// a mod's re-send would lose it. An email ("name@mail.com") is not an @file: the @ must start a word.
export const mentionsFile = (text: string) =>
  /\[(Image|File)\b|(^|[\s(`'"])@[\w./\\-]+\.\w{1,5}\b|\b[A-Za-z]:[\\/]\S+\.\w{1,5}\b|(^|[\s(`'"])~?\/[\w.-]+\/\S*\.\w{1,5}\b/i.test(text)

// The real check on Haiku's guess: a complaint or a stuck turn steps the route up one rung.
// Effort first (the cache is kept), then Sonnet -> Opus; nothing above Opus high.
// held: the person locked the model, so only the effort may rise.
export const escalate = (route: Route, reason: string, held = false): Route | null => {
  if (held) return EFFORTS.indexOf(route.effort) < EFFORTS.indexOf('high') ? { ...route, effort: 'high', tier: 'HARD', reason, escalated: true } : null
  if (route.family === 'haiku') return { family: 'sonnet', effort: 'medium', tier: 'NORMAL', reason, escalated: true }
  const i = EFFORTS.indexOf(route.effort)
  // Straight to high: each rung in between was one more wrong answer, which costs far more than the extra effort.
  if (i < EFFORTS.indexOf('high')) return { ...route, effort: 'high', tier: 'HARD', reason, escalated: true }
  return route.family === 'sonnet' ? { ...route, family: 'opus', reason, escalated: true } : null
}

// Model lock: a model switch in a long chat rewrites its whole cached conversation (measured ~30x a normal turn),
// so above LOCK_AT chat tokens nothing switches automatically, up or down; effort may (measured: cache kept).
// Escalation may pass only under a small cost cap.
export const LOCK_AT = 30_000
export const RANK: Record<Family, number> = { haiku: 0, sonnet: 1, opus: 2, fable: 3 }
export const ESCALATE_MAX_USD = 0.4
const WRITE_PER_M: Record<Family, number> = { fable: 10, opus: 5, sonnet: 2.5, haiku: 0.125 } // $ per million cache-write tokens
// "Keep going" holds for the next 50k of chat, then Shorten is offered again; a chat that shrank since (/compact) starts over.
export const KEEP_GOING_FOR = 50_000
export const keepGoingHolds = (chat: number, keptAt: number | undefined) => keptAt !== undefined && chat >= keptAt && chat < keptAt + KEEP_GOING_FOR
export const isLocked = (chatTokens: number, at = LOCK_AT) => chatTokens > at
// Moving a locked chat up to a stronger model: below this size it switches in place (one cache re-write, nothing summarized away);
// above it (or above the new-task size, if that is set higher) the chat is shortened first.
export const UP_SHORTEN_MIN = 60_000
// Past an hour the cache has expired, so the next message re-writes the chat on any model: a switch costs nothing extra.
export const COLD_AFTER_MS = 3_600_000
export const isCold = (lastTurnAt: number | undefined, now: number) => lastTurnAt !== undefined && now - lastTurnAt > COLD_AFTER_MS
// A chat's start-up size is its first reply's context; anything bigger than this is a reopened chat, not a start.
export const START_MAX = 150_000
// "Long" counts only the chat above its start-up size: a compaction can never go below that start (~70-80k on the desktop app)
// plus a ~30k summary, so shortening a chat of 50k saves ~20k a step and costs a re-written cache, a summary and ~30 s of waiting.
export const longSize = (total: number, base: number) => Math.max(0, total - base)
export const rewriteUsd = (tokens: number, model = 'opus') =>
  (tokens * WRITE_PER_M[familyOf(model) ?? 'opus']) / 1e6
export const canEscalate = (lock: number | undefined, model = 'opus') => lock === undefined || rewriteUsd(lock, model) <= ESCALATE_MAX_USD
// "claude-opus-5-6[1m]" → "Opus 5.6", "claude-opus-4-20250514" → "Opus 4", "claude-3-5-sonnet-20241022" → "Sonnet 3.5", "opus" → "Opus".
export const modelName = (id?: string) => {
  const f = familyOf(id)
  if (!id || !f) return id || '?'
  const s = id.toLowerCase().replace(/\d{6,}/g, '')
  const m = new RegExp(`${f}-(\\d{1,2})(?:-(\\d{1,2}))?(?![\\d])`).exec(s) ?? new RegExp(`claude-(\\d{1,2})(?:-(\\d{1,2}))?-${f}`).exec(s)
  return `${f[0]!.toUpperCase()}${f.slice(1)}${m ? ` ${m[1]}${m[2] ? `.${m[2]}` : ''}` : ''}`
}
export const effortName = (e?: string) => (!e ? '' : e === 'xhigh' ? 'Extra' : e[0]!.toUpperCase() + e.slice(1))

// --- Stuck signals within one turn: the same command failing twice, or re-editing the same spot.
export type Watch = { fails: Record<string, number>; errors: Record<string, number>; lastNew: Record<string, string>; spots: Record<string, number> }
export const freshWatch = (): Watch => ({ fails: {}, errors: {}, lastNew: {}, spots: {} })
export type ToolSeen = { tool: string; ok: boolean; command?: string; error?: string; file?: string; oldText?: string; newText?: string }

const lineOverlap = (a: string, b: string) => a.split('\n').some(l => l.trim().length > 10 && b.includes(l.trim()))

export const stuckReason = (w: Watch, t: ToolSeen): string | undefined => {
  if (t.tool === 'Bash' && !t.ok && t.command) {
    const key = t.command.trim()
    w.fails[key] = (w.fails[key] ?? 0) + 1
    if (w.fails[key] === 2) return 'the same command failed twice'
  }
  // The same error from any tool (a test re-run another way, the same build error): works in any language, no complaint needed.
  const err = t.ok ? undefined : t.error?.split('\n').map(l => l.trim()).find(l => l.length > 10)?.slice(0, 200)
  if (err) {
    w.errors[err] = (w.errors[err] ?? 0) + 1
    if (w.errors[err] === 2) return 'the same error came back twice'
  }
  if (t.tool === 'Edit' && t.ok && t.file && t.oldText !== undefined) {
    const prev = w.lastNew[t.file]
    w.lastNew[t.file] = t.newText ?? ''
    if (prev && lineOverlap(t.oldText, prev)) {
      w.spots[t.file] = (w.spots[t.file] ?? 0) + 1
      if (w.spots[t.file] === 2) return 'it keeps re-editing the same spot'
    }
  }
  return undefined
}

// --- Usage windows for the banner.
export type Window = { pct: number; resetsAt?: string; at?: number; api?: boolean; app?: boolean } // at: when it was read; api: the account's own figure; app: as the Claude app shows it
export const APP_HOLDS = 120_000 // the app's figure stands this long against a chat's own, so the bar shows the number the app shows

// Two readings of one limit. A reading whose time is unknown only fills an empty bar. The account's own figure is the truth: its newest reading wins even when lower or without a
// reset time (a usage reset drops the figure, and an unused window has no reset time yet). Otherwise a later reset is a
// newer window and wins; within one window the higher figure wins (a chat's own figure lags until that chat gets a reply).
export const merge = (a?: Window, b?: Window): Window | undefined => {
  if (!a || !b) return a ?? b
  if ((a.at === undefined) !== (b.at === undefined)) return a.at === undefined ? b : a
  const ta = a.at ?? 0, tb = b.at ?? 0
  if (a.app && !b.api && tb - ta < APP_HOLDS) return a
  if (b.app && !a.api && ta - tb < APP_HOLDS) return b
  if (b.api && tb >= ta && !(a.api && ta === tb && a.pct > b.pct)) return b
  if (a.api && ta >= tb) return a
  const ra = Date.parse(a.resetsAt ?? '') || 0, rb = Date.parse(b.resetsAt ?? '') || 0
  if (Math.abs(ra - rb) > 60_000) return ra > rb ? a : b
  return a.pct !== b.pct ? (a.pct > b.pct ? a : b) : ta >= tb ? a : b
}

// " · 2m ago" once a reading is over 90 s old; nothing while it is fresh or its time is unknown.
export const ago = (at: number | undefined, now: number) => {
  const m = at === undefined ? 0 : Math.round((now - at) / 60_000)
  return at === undefined || now - at < 90_000 ? '' : ` · ${m < 60 ? `${m}m` : `${Math.floor(m / 60)}h`} ago`
}

// Past its reset time a window is empty again until fresh numbers arrive.
export const current = (w: Window | undefined, now: number): Window | undefined =>
  w?.resetsAt && Date.parse(w.resetsAt) <= now ? { pct: 0 } : w

// Before and now, per message, for the table in Settings. bin/steps.js reads it from Claude Code's own chat files, so nothing runs while
// Autopilot is off; all Autopilot keeps is when it was on in which chat (spans) and what its own checks cost, both written while it is on.
// before and now each hold the totals of quick, medium and big messages (by the steps they took), so like is compared with like.
export type Total = { n: number; usd: number; sec: number }
export type Compare = { since: number; before: Total[]; now: Total[] }
export type OnLog = { since: number; checks: number; chats: Record<string, [number, number][]> }
export const ON_CHATS = 300
// One finished turn. The chat's last span grows, unless Autopilot was switched off in between (its end is before onSince): then a new one starts.
export const addOn = (log: OnLog | undefined, chat: string, from: number, to: number, onSince: number, checks: number): OnLog => {
  const old = log?.chats?.[chat] ?? [], last = old[old.length - 1]
  const spans: [number, number][] = last && last[1] >= onSince ? [...old.slice(0, -1), [last[0], to]] : [...old, [from, to]]
  const chats = Object.entries({ ...log?.chats, [chat]: spans }).sort((a, b) => b[1].at(-1)![1] - a[1].at(-1)![1]).slice(0, ON_CHATS)
  return { since: log?.since ?? from, checks: (log?.checks ?? 0) + checks, chats: Object.fromEntries(chats) }
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SIZE_NAMES = ['Quick (up to 5 steps)', 'Medium (6 to 24)', 'Big (25 or more)']
export const ENOUGH = 5 // messages of one size before a change is shown: fewer say nothing
const took = (sec: number) => (sec < 90 ? `${Math.round(sec)}s` : `${Math.round(sec / 60)} min`)
const change = (from: number, to: number) => { const p = from > 0 ? Math.round((to / from - 1) * 100) : 0; return p === 0 ? 'same' : `${p < 0 ? '−' : '+'}${Math.abs(p)}%` }
export type CompareRow = { label: string; before: string; now: string; change: string }
export const compareRows = (c: Compare): CompareRow[] => {
  const cell = (t: Total) => (t.n ? `$${(t.usd / t.n).toFixed(2)} · ${took(t.sec / t.n)}` : '–')
  const rows = c.before.map((b, k) => {
    const w = c.now[k]!, ready = b.n > 0 && w.n >= ENOUGH
    return { label: SIZE_NAMES[k]!, before: cell(b), now: cell(w), change: ready ? `${change(b.usd / b.n, w.usd / w.n)} · ${change(b.sec / b.n, w.sec / w.n)}` : b.n && w.n ? `${w.n} of ${ENOUGH} messages` : '–' }
  })
  // The same messages as before, each size at what it takes now: a week of small questions does not look like a saving.
  const used = c.before.map((b, k) => ({ b, w: c.now[k]! })).filter(x => x.b.n > 0)
  if (!used.length || used.some(x => x.w.n < ENOUGH)) return rows
  const sum = (f: (x: { b: Total; w: Total }) => number) => used.reduce((a, x) => a + f(x), 0), n = sum(x => x.b.n)
  const was = { n, usd: sum(x => x.b.usd), sec: sum(x => x.b.sec) }, is = { n, usd: sum(x => (x.w.usd / x.w.n) * x.b.n), sec: sum(x => (x.w.sec / x.w.n) * x.b.n) }
  return [...rows, { label: 'Your usual mix', before: cell(was), now: cell(is), change: `${change(was.usd, is.usd)} · ${change(was.sec, is.sec)}` }]
}
export const compareNote = (c: Compare | undefined) => {
  if (!c) return 'Reading your chats…'
  const d = new Date(c.since), day = `${d.getDate()} ${MONTHS[d.getMonth()]}`
  return `Usage · time for one message, on average. Before: the 30 days up to ${day}. Now: ${c.now.some(t => t.n) ? `since then, with Autopilot on` : 'fills in as you work with Autopilot on'}. Usage is in API prices, so look at the change, not the amount.`
}

// "3h 12m", "3d 4h", "now": time left until an ISO reset moment.
export const resetsIn = (iso: string | undefined, now: number) => {
  const ms = iso ? Date.parse(iso) - now : NaN
  if (!Number.isFinite(ms)) return '?'
  const m = Math.max(0, Math.round(ms / 60_000))
  return m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`
}

export const bar = (pct: number, width = 10) => {
  const full = Math.round((Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0)) / 100) * width)
  return '▓'.repeat(full) + '░'.repeat(width - full)
}

// The account usage endpoint (what /usage shows), utilization 0-100.
type Raw = { utilization?: number | null; resets_at?: string | null } | null | undefined
export const parseUsage = (text: string): { five?: Window; week?: Window } => {
  const b = JSON.parse(text) as { five_hour?: Raw; seven_day?: Raw }
  const one = (w: Raw): Window | undefined => (typeof w?.utilization === 'number' ? { pct: w.utilization, resetsAt: w.resets_at ?? undefined } : undefined)
  return { five: one(b.five_hour), week: one(b.seven_day) }
}

// The Claude app's own usage card, through its get_usage tool: the same figures, with any extra allowance or reset already in them.
// A limit the card leaves out is an unused one (right after a reset). undefined: the app could not say.
export const parseAppUsage = (text: string): { five?: Window; week?: Window } | undefined => {
  let plan: { status?: string; windows?: { label?: string; percentUsed?: number; resetsAt?: string | null }[] } | undefined
  try { plan = (JSON.parse(text) as { plan?: typeof plan } | null)?.plan } catch { return undefined }
  if (plan?.status !== 'ok' || !Array.isArray(plan.windows)) return undefined
  const all = plan.windows.filter(w => typeof w?.percentUsed === 'number' && Number.isFinite(w.percentUsed)), one = (re: RegExp): Window | undefined => {
    const w = all.find(x => re.test(String(x.label)))
    return w && { pct: w.percentUsed!, resetsAt: w.resetsAt ?? undefined }
  }
  const five = one(/5\s*-?\s*h/i), week = one(/week.*all|all.*week/i) ?? one(/week/i)
  return five || week ? { five: five ?? { pct: 0 }, week } : undefined
}

// The desktop app puts hidden <system-reminder> notes in front of what the user typed; the request is what follows.
export const splitNotes = (text: string) => {
  const head = /^(\s*<system-reminder>[\s\S]*?<\/system-reminder>)*\s*/.exec(text)?.[0] ?? ''
  return { head, body: text.slice(head.length) }
}


// "0.14.0" vs "0.13.3": true when a is a later version than b. Anything unparsable counts as not newer.
export const newer = (a: string, b: string) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number)
  if ([...x, ...y].some(n => !Number.isInteger(n))) return false
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)
  return false
}

// What changed since `mine`, from a CHANGELOG.md whose sections start "## 0.21.0": the bullets of every newer version, newest first.
// Every version between this copy and the newest, each line marked with its version: one update installs all of them at once.
export const changesSince = (md: string, mine: string, max = 40) => {
  const out: string[] = []
  let take: string | undefined
  for (const line of md.split(/\r?\n/)) {
    const h = /^##\s+v?(\d+(?:\.\d+)*)/.exec(line)
    if (h) take = newer(h[1]!, mine) ? h[1] : undefined
    else if (take && /^\s*[-*]\s+/.test(line)) out.push(`${take}: ${line.replace(/^\s*[-*]\s+/, '').trim()}`)
  }
  return out.length > max ? [...out.slice(0, max - 1), `…and ${out.length - max + 1} more on GitHub`] : out
}

// One change for the What's new card: the version it came with, a short opening ("Swarms.", "Fixed:") drawn strong, and the rest.
export const newsLine = (line: string) => {
  const m = /^(\d+(?:\.\d+)*): (.*)$/s.exec(line), text = m ? m[2]! : line
  const lead = /^(.{3,60}?[.:]) (?=\S)/.exec(text)?.[1] ?? ''
  return { version: m?.[1] ?? '', lead, text: text.slice(lead.length).trim() }
}

// Plugins only when asked. A listing line "- plugin:name: description" becomes the name with the start of its description, grouped by
// plugin: Claude still knows what each one is for (so it can pick the right one for the task), but pays for a fraction of the text.
// Names alone hid what a skill does, so Claude never used one unless the user named it. The app's own skills (anthropic-skills) and this mod's stay whole.
export const ON_DEMAND_NOTE = 'Plugin skills and agents, with their descriptions shortened (call one as plugin:name). Use one when the user asks for it, or when the task clearly matches what it is for.'
const KEEP = new Set(['anthropic-skills', 'autopilot'])
// Plugins that run only when the person calls them: listed by name alone, under a line that says so (taste-skill carries the same
// design-taste-frontend skill as the plugin of that name).
export const CALL_ONLY = new Set(['superpowers', 'frontend-design', 'ui-ux-pro-max', 'design-taste-frontend', 'taste-skill'])
export const CALL_ONLY_NOTE = 'Use these only when the user names one or types its slash command, never by your own choice (call one as plugin:name):'
// Tools whose full descriptions go out with every message though they are rarely called (measured over 45 days: 15 tools, 4 calls of 16,800).
// They wait behind Claude's tool search instead: listed by name, loaded when wanted.
export const LATER_TOOLS = new Set([
  ...['edit_version', 'get_artifact', 'guide', 'list_artifacts', 'publish_files', 'publish_version', 'read_artifact'].map(t => `mcp__claude-artifacts__${t}`),
  'mcp__visualize__read_me', 'mcp__visualize__show_widget', 'SearchPlugins', 'SuggestPluginInstall', 'SuggestSkills', 'ReportFindings', 'ScheduleWakeup', 'ListAgents',
])
export const SHORT_DESC = 80
// The first sentence of a description, cut at a word boundary to SHORT_DESC characters.
export const shortDesc = (d: string) => {
  const s = d.trim().replace(/\s+/g, ' ').split(/(?<=[.!?])\s/)[0]!.replace(/[.\s]+$/, '')
  if (s.length <= SHORT_DESC) return s
  const cut = s.slice(0, SHORT_DESC)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 40 ? cut.lastIndexOf(' ') : SHORT_DESC).replace(/[\s.,;:…-]+$/, '')}…`
}
export const trimListing = (text: string) => {
  const kept: string[] = [], groups = new Map<string, string[]>()
  let keeping = true // lines that do not start "- " continue the entry above them
  for (const line of text.split('\n')) {
    const m = /^- ([\w.-]+):([\w.:-]+?)(?::\s+(.*)|$)/.exec(line)
    if (m && !KEEP.has(m[1]!)) {
      const d = m[3] && !CALL_ONLY.has(m[1]!) ? shortDesc(m[3]) : ''
      groups.set(m[1]!, [...(groups.get(m[1]!) ?? []), d ? `${m[2]!} (${d})` : m[2]!])
      keeping = false
    } else if (line.startsWith('- ') || keeping) {
      kept.push(line)
      keeping = true
    }
  }
  if (!groups.size) return text
  const list = (called: boolean) => [...groups].filter(([p]) => CALL_ONLY.has(p) === called).map(([p, names]) => `- ${p}: ${names.join('; ')}`)
  const free = list(false), called = list(true)
  return [...kept, ...(free.length ? [ON_DEMAND_NOTE, ...free] : []), ...(called.length ? [CALL_ONLY_NOTE, ...called] : [])].join('\n')
}
// Plugins that load themselves into every chat's start: their block is cut, the rest of the same text stays.
const START_TEXTS = [
  /<EXTREMELY_IMPORTANT>\s*You have superpowers\.[\s\S]*?<\/EXTREMELY_IMPORTANT>\s*/, // Superpowers
  /PONYTAIL MODE ACTIVE[\s\S]*?## Levels[^\n]*\n+(?:\|[^\n]*(?:\n|$))+/, // Ponytail at a chat's start
  /Ponytail is active for this prompt:[^\n]*\n?/, // Ponytail's per-message reminder
]
const cutPlain = (text: string) => START_TEXTS.reduce((t, re) => t.replace(re, ''), text)
// A hook may answer in JSON ({ hookSpecificOutput: { additionalContext } }), where line breaks are escaped and the plain patterns miss:
// the block is cut inside additionalContext, and a JSON left with nothing to say becomes empty.
export const cutStartTexts = (text: string) => {
  try {
    const o = JSON.parse(text) as { hookSpecificOutput?: { additionalContext?: unknown } }
    const ctx = o?.hookSpecificOutput?.additionalContext
    if (typeof ctx !== 'string') return cutPlain(text)
    const cut = cutPlain(ctx)
    if (cut === ctx) return text
    return cut.trim() ? JSON.stringify({ ...o, hookSpecificOutput: { ...o.hookSpecificOutput, additionalContext: cut } }, null, 2) : ''
  } catch { return cutPlain(text) }
}

// The settings.json entry Claude installs Autopilot from, pinned to a release tag (`v0.19.0`) or, with no tag, following the latest.
export const AP_REPO = 'ImLiquify/claude-autopilot'
const AP_SOURCE = /("autopilot"\s*:\s*\{\s*"source"\s*:\s*)\{[^{}]*\}/
export const pinnedTag = (settings: string) => /"ref"\s*:\s*"([^"]*)"/.exec(AP_SOURCE.exec(settings)?.[0] ?? '')?.[1]
export const pinSource = (settings: string, tag?: string) =>
  settings.replace(AP_SOURCE, (_, head: string) => `${head}{ "source": "github", "repo": "${AP_REPO}"${tag ? `, "ref": "${tag}"` : ''} }`)

// A warning before a usage limit is hit: once at 80% and once at 95% of each window. `last` is the key of the last one shown, shared by all chats.
// The reset time is rounded to 10 minutes, because two readings of one window can differ by seconds.
export const limitWarning = (w: Window | undefined, last: unknown): { level: number; key: string } | undefined => {
  const level = w?.resetsAt ? [95, 80].find(l => w.pct >= l) : undefined
  if (!w || !level) return undefined
  const win = Math.round(Date.parse(w.resetsAt!) / 600_000)
  return last === `${win}:${level}` || last === `${win}:95` ? undefined : { level, key: `${win}:${level}` }
}

// /why: this chat's last model picks from the routing log, in plain words.
export type TraceRow = { event?: string; chat?: string; routed?: boolean; text?: string; reason?: string; id?: string; pin?: string; model?: string; route?: { family: string; effort: string; reason: string } | null; helpers?: number; steps?: number; cost?: number; solo?: number }
export const whyText = (rows: readonly TraceRow[], chat: string) => {
  const out: { said?: string; id?: string; rest: string }[] = []
  let said = ''
  for (const r of rows) {
    if (r.chat !== chat) continue
    if (r.event === 'prompt' && r.routed) said = (r.text ?? '').replace(/\s+/g, ' ').trim()
    if (r.event === 'routed') out.push(r.route ? { said, id: r.id ?? r.pin ?? r.route.family, rest: `${effortName(r.route.effort)} (${r.route.reason}${r.pin ? ', model locked by you' : ''})` } : { said, id: r.pin, rest: r.pin ? '(model locked by you, your own effort)' : 'your own model and effort' })
    if (r.event === 'shorten') out.push({ rest: `Shortened the chat: ${(r.reason ?? '').replace(/\s+/g, ' ').replace(/^\W+/, '').trim()}` })
    if (r.event === 'swarm') out.push({ rest: `Swarm: ${swarmResult(r.helpers ?? 0, r.steps ?? 0, r.cost ?? 0, r.solo ?? 0)}` })
    const last = out[out.length - 1]
    if (r.event === 'turn' && r.model && last?.id) last.id = r.model // the version that really answered
  }
  return out.length ? out.slice(-6).map(o => (o.said === undefined ? o.rest : `"${o.said}" → ${o.id ? `${modelName(o.id)} ` : ''}${o.rest}`)).join('\n') : 'No model picks logged for this chat yet. Send a message first.'
}

// Usage reads that keep failing wait longer each time: 10 s, 20 s, 40 s … up to 10 minutes.
// The Claude app may join a chat some seconds after it starts, so its first refusals are soon asked again; one that stays away (the terminal, VS Code) is left alone.
export const appRetry = (fails: number) => (fails > 6 ? 600_000 : 5_000 * 2 ** (fails - 1))
export const backoff = (fails: number) => Math.min(600_000, 10_000 * 2 ** Math.max(0, fails - 1))

// The home folder itself is never a project (graphify would map everything in it), on any system.
export const isHome = (cwd: string, home: string) => {
  const n = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()
  return !!home && n(cwd) === n(home)
}

// ---------- Settings: each choice in plain words, with the number behind it. 0 = never.
export type Choice = { key: string; label: string; help: string; options: readonly (readonly [string, number])[]; def: number; plain?: boolean } // plain: not a size
export const CHOICES: readonly Choice[] = [
  // 100k of chat on top of the start-up size: past that every step re-reads a lot and answers get vaguer, and a 200k-window model is near its own limit.
  { key: 'longAt', label: 'Shorten a chat when it gets long', def: 100_000,
    help: 'Claude re-reads the whole chat for every message, so a long chat costs more each time. Autopilot runs /compact on it: same chat, the older part summarized, the latest messages kept.',
    options: [['Sooner', 70_000], ['Normal', 100_000], ['Later', 150_000], ['Never', 0]] },
  { key: 'freshAt', label: 'Shorten the chat when I switch to a different task', def: 60_000,
    help: 'Only for a new, unrelated task, and only once the chat is bigger than this. Runs /compact with a short summary: same chat, nothing deleted. With Compact + Clear below, it clears instead, with a full handoff note.',
    options: [['Sooner', 40_000], ['Normal', 60_000], ['Later', 100_000], ['Never', 0]] },
  { key: 'lockAt', label: 'Stop switching models once a chat is', def: 30_000,
    help: 'Switching models in a long chat makes Claude re-read all of it, which costs about as much as 30 normal messages. Effort can still change, and the model can again after /compact or an hour away.',
    options: [['Short', 30_000], ['Medium', 60_000], ['Long', 100_000]] },
  { key: 'shortenHow', label: 'How to shorten a chat', def: 0, plain: true,
    help: 'Compact only: /compact summarizes the chat in place. Compact + Clear: a long chat on the same task is still compacted, but a switch to a new task clears the chat and starts fresh from a full handoff note (your messages word for word, files changed, how to run and test, what failed, the next step, and where the old chat is saved). A fresh chat costs less per message and keeps Claude focused. In the desktop app the old messages leave the window.',
    options: [['Compact only', 0], ['Compact + Clear', 1]] },
  { key: 'swarmMax', label: 'Helpers in a swarm', def: 5, plain: true,
    help: 'The most Sonnet helpers that work at the same time in one chat. More finish a big job sooner, and use your 5-hour limit faster while they run.',
    options: [['Up to 3', 3], ['Up to 5', 5], ['Up to 8', 8]] },
]
// A stored value only counts when it is one of the options; anything else is the default.
export const choiceValue = (c: Choice, stored: unknown) => (c.options.some(([, n]) => n === stored) ? (stored as number) : c.def)
export const sizeText = (n: number) => (n === 0 ? 'never' : `${Math.round(n / 1000)}k tokens`)

// --- Hand-off: a long job runs in a helper's own small chat, so its steps stop re-reading this one.
export type Helper = 'worker' | 'expert'
export type Hand = Helper | 'swarm' // swarm: several workers at the same time, briefed and checked by Opus
// The check's last word. Anything else (SOLO, a missing word) keeps the job in the chat.
export const parseHand = (answer: string): Hand | undefined => (/\bSWARM\b/i.test(answer) ? 'swarm' : /\bWORKER\b/i.test(answer) ? 'worker' : /\bEXPERT\b/i.test(answer) ? 'expert' : undefined)
export const HAND_MARK = 'Autopilot hand-off:'
export const HAND_MIN_CHAT = 30_000
// A helper only pays off when the chat is big enough to be worth not re-reading, or when the helper's model is cheaper than the chat's.
export const worthHanding = (hand: Helper, chat: number, main: Family) => chat >= HAND_MIN_CHAT || (hand === 'worker' && RANK[main] > RANK.sonnet)
export const handNote = (hand: Helper) => `<system-reminder>${HAND_MARK} this looks like a long job, and every step done in this chat re-reads the whole chat. Unless one of the exceptions below applies, do not do the steps yourself:
1. Write a brief that stands alone, because the helper sees nothing of this chat: the goal, every file path, name, value and preference from this chat that the job depends on, what must not be touched, and what done looks like.
2. Spawn autopilot:${hand} with that brief (several at once when parts of the job are independent).
3. When it reports, check the result yourself against what the user asked: open what it made or run it. Fix small things yourself and send bigger ones back to the helper.
4. Tell the user what was done and what you checked.
Do the job yourself instead when it turns out to be only a few steps, when it needs the user's answers along the way, when it depends on images or files that only exist in this chat, when it needs a browser, another app or a connector (the helper only has files, the command line and web search). A build still goes to the helper: describe the look and feel you want in the brief in detail (layout, colours, motion, polish). When it reports, open the result, and if it looks plainer than what you would have made yourself, improve the look yourself before you answer.</system-reminder>`

// API list prices per million tokens (input, output), and what re-reading cached text costs as a share of the input price. Saving text for an hour is twice the input price, for five minutes 1.25 times.
const PRICE: Record<Family, [number, number]> = { haiku: [0.1, 0.5], sonnet: [2, 10], opus: [4, 20], fable: [8, 40] }
const REREAD: Record<Family, number> = { haiku: 0.1, sonnet: 0.05, opus: 0.05, fable: 0.025 }
export type Tokens = { input_tokens: number; output_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number; ephemeral_5m_input_tokens?: number }
export const HELPER_START = 10_000 // a helper's own start-up (system prompt and tools), which the chat would not have paid again
const rereadOf = (tokens: number, f: Family) => (tokens * PRICE[f][0] * REREAD[f]) / 1e6
export const costOf = (u: Tokens, f: Family) => {
  const short = Math.min(u.ephemeral_5m_input_tokens ?? 0, u.cache_creation_input_tokens)
  const usd = ((u.input_tokens + (u.cache_creation_input_tokens - short) * 2 + short * 1.25) * PRICE[f][0] + u.output_tokens * PRICE[f][1]) / 1e6 + rereadOf(u.cache_read_input_tokens, f)
  return f === 'haiku' && u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens > 100_000 ? usd * 5 : usd // Haiku's price for a prompt over 100k
}
// What the hand-off cost against the same steps done in the chat: the same tokens at the chat's model (less the helper's own start-up,
// which the chat would not have paid), plus the chat re-read on every step. A job too short to pay the start-up back shows as a loss.
// main: the model that would have done the job; lead: the chat's model, which writes the brief and checks (Opus in a swarm).
export const handResult = (u: Tokens, helper: Family, main: Family, steps: number, chatTokens: number, lead: Family = main) => {
  // The chat's own share of a hand-off: about two extra steps (writing the brief, checking the report) and the brief's text.
  const cost = costOf(u, helper) + rereadOf(2 * chatTokens, lead) + (1500 * PRICE[lead][1]) / 1e6
  const startUp = (Math.min(u.cache_creation_input_tokens, HELPER_START) * PRICE[main][0] * 2) / 1e6
  const solo = costOf(u, main) - startUp + rereadOf(steps * chatTokens, main)
  return { cost, solo, saved: solo - cost }
}
// The last hand-offs' savings: paused when the last five together lost.
export type HandTally = { n: number; saved: number; last: number[]; paused?: boolean }
export const tallyHand = (t: HandTally | undefined, saved: number): HandTally => {
  const last = [...(t?.last ?? []), saved].slice(-5)
  return { n: (t?.n ?? 0) + 1, saved: (t?.saved ?? 0) + saved, last, paused: last.length === 5 && last.reduce((a, b) => a + b, 0) < 0 }
}

// --- Swarm: a big job that splits into separate parts. Opus plans it and writes the briefs, Sonnet helpers do the parts at the same time, Opus checks the whole.
export const SWARM_MARK = 'Autopilot swarm:'
export const SWARM_USAGE_MAX = 85 // percent of the 5-hour limit: past it no swarm starts by itself, because one cut off by the limit leaves its parts half done
// The chat that leads a swarm: Opus at least, and high effort, because the split and the briefs decide the result.
export const swarmLead = (r: Route): Route => ({ ...r, family: RANK[r.family] < RANK.opus ? 'opus' : r.family, effort: r.effort === 'xhigh' ? 'xhigh' : 'high', reason: 'swarm: Opus plans, Sonnet does' })
export const swarmNote = (max: number) => `<system-reminder>${SWARM_MARK} this looks like a big job that splits into separate parts. The person has swarming switched on, so use helpers without asking: you plan, brief and check; Sonnet helpers do the parts at the same time, each in its own small chat.
1. Look around just enough to split it well. Decide everything the parts share yourself: names, formats, interfaces, style. If several parts build on the same piece, make that piece first.
2. Split it into 2 to ${max} parts. No part needs another part's result, and no two parts change the same file. Group small ones: a part worth less than about ten steps costs more than it saves.
3. Write each part a brief that stands alone, because a helper sees nothing of this chat: the goal, its own part, the exact files or folders that are its own, the shared decisions, the person's preferences that matter, what not to touch, what done looks like and how to check it.
4. Spawn autopilot:worker once per part, all in one message so they run together. Keep what needs taste or hard reasoning for yourself.
5. Do not do their parts while they work. When they report one at a time, answer in a line at most until the last one is in.
6. Then check the whole yourself: open what they made or run it, and look at the seams between the parts. Fix small things yourself and send bigger ones back.
7. Tell the person what was done, by how many helpers, and what you checked.
Do it yourself instead when, after looking, it is smaller than it seemed, does not split cleanly, needs the person's answers along the way, or needs a browser, another app or a connector (a helper only has files, the command line and web search).</system-reminder>`
// For jobs the check cannot see coming, above all a "yes, do it" after a plan: one standing line, in chats that start with swarming on.
export const SWARM_RULE = 'The user has switched swarming on: that is their standing request to use helper agents for big jobs, so there is no need to ask. When a job is long and splits into three or more separate parts (often right after a plan is approved), do not do the parts one by one: decide what they share, then give each part to an autopilot:worker helper, all in one message, with a brief that stands alone (goal, its part, the files that are its own, shared decisions, what done looks like). No two parts may change the same file. Then check the whole yourself. Short jobs, single fixes and work judged by its look or wording stay with you.'
export const swarmFull = (max: number) => `Autopilot: ${max} helpers are already working, which is the limit in its Settings. Start this part when one of them reports back.`
export const swarmResult = (n: number, steps: number, cost: number, solo: number) =>
  `${n === 1 ? '1 helper' : `${n} helpers`} did ${steps} step${steps === 1 ? '' : 's'} for about ${Math.round((Math.abs(solo - cost) / Math.max(solo, 0.0001)) * 100)}% ${solo >= cost ? 'less' : 'more'} than doing them in this chat.`
export const swarmText = (s: { n: number; left: number }) => `swarm: ${s.left} of ${s.n} helper${s.n === 1 ? '' : 's'} working`

// ---------- The mascot between turns: it looks around, then plays (a random activity, never the same one twice
// running), rests, plays again, and falls asleep once nothing has happened for 15 minutes.
export const ACTS = ['guitar', 'games', 'rope', 'juggle'] as const
export type Act = (typeof ACTS)[number]
export const SLEEP_MS = 15 * 60_000
export const PLAY_AFTER_MS = 30_000 // looking around first
export const PLAY_MS = 60_000 // one activity
export const REST_MS = 45_000 // looking around between activities
// Where ms of idle time falls: looking around, the n-th activity (0, 1, ...), or asleep.
export const idleStage = (ms: number): 'idle' | 'sleep' | number => {
  if (ms >= SLEEP_MS) return 'sleep'
  if (ms < PLAY_AFTER_MS) return 'idle'
  const t = ms - PLAY_AFTER_MS, round = PLAY_MS + REST_MS
  return t % round < PLAY_MS ? Math.floor(t / round) : 'idle'
}
export const pickAct = (prev?: Act, r = Math.random()): Act => {
  const pool = ACTS.filter(a => a !== prev)
  return pool[Math.min(pool.length - 1, Math.floor(r * pool.length))]!
}

// --- Trim command output: what a terminal would show, minus exact repeats. Lossless where it matters: a unique line is never
// dropped, an error line is never collapsed, short output is left as it is, and each collapse says how many lines it stood for.
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g
const ALARM = /error|fail|warn|exception|traceback|panic|fatal/i
export const TRIM_MIN = 2000
export const trimOutput = (text: string): { text: string; cut: number } => {
  if (text.length < TRIM_MIN) return { text, cut: 0 }
  // A progress bar redraws its line with \r: only its last state is what anyone saw.
  const lines = text.replace(ANSI, '').split('\n').map(l => (l.includes('\r') ? l.split('\r').filter(Boolean).pop() ?? '' : l).trimEnd())
  const out: string[] = []
  let cut = 0
  for (let i = 0; i < lines.length; ) {
    let j = i + 1
    while (j < lines.length && lines[j] === lines[i]) j++
    const n = j - i
    const note = lines[i]!.trim() ? `… (the line above repeated ${n - 1} more times)` : ''
    // A run is folded only when its note is shorter than the lines it stands for: three short lines would grow.
    if (n >= 3 && !ALARM.test(lines[i]!) && (n - 1) * (lines[i]!.length + 1) > note.length + 1) {
      out.push(lines[i]!)
      if (note) out.push(note)
      cut += n - 1
    } else out.push(...lines.slice(i, j))
    i = j
  }
  const joined = out.join('\n')
  // Never hand back something longer than what came in.
  return joined.length < text.length ? { text: joined, cut } : { text, cut: 0 }
}
