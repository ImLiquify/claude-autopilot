// What a message costs and how long it takes, before this Autopilot and with it, at API list prices. Usage: steps.js <on.json>
// on.json (written by Autopilot while it is on) says since when, and when it was on in which chat. Now: messages sent with it on. Before: the
// 30 days before that (without the file: the last 30 days). Messages sent with it off since then count on neither side.
// Prints {since, before: [quick, medium, big], now: [...]}, each {n, usd, sec} in total, sized by the steps a message took. Reads only; no tokens.
const fs = require('fs'), path = require('path'), os = require('os')
const { linesOf } = require('./lines.js')
const root = path.join(os.homedir(), '.claude', 'projects')
const MONTH = 30 * 86400_000
const SLACK = 5_000 // a reply is logged a moment before or after the turn's own clock
const WAIT = 180_000 // a longer silence is the person being away, unless a helper was working
const SIZES = [5, 24] // up to 5 steps: quick; up to 24: medium; more: big
// [input, output, re-reading as a share of input]; the same figures as PRICE and REREAD in hooks/logic.ts
const PRICE = { haiku: [0.1, 0.5, 0.1], sonnet: [2, 10, 0.05], opus: [4, 20, 0.05], fable: [8, 40, 0.025] }
const n = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0)
const usdOf = (model, u) => {
  const f = /haiku|sonnet|opus|fable/i.exec(model)?.[0].toLowerCase()
  if (!f) return undefined
  const [i, o, r] = PRICE[f], input = n(u.input_tokens), save = n(u.cache_creation_input_tokens), read = n(u.cache_read_input_tokens)
  const short = Math.min(n(u.cache_creation?.ephemeral_5m_input_tokens), save)
  const usd = ((input + (save - short) * 2 + short * 1.25 + read * r) * i + n(u.output_tokens) * o) / 1e6
  return f === 'haiku' && input + save + read > 100_000 ? usd * 5 : usd
}
const list = d => { try { return fs.readdirSync(d, { withFileTypes: true }) } catch { return [] } }
const touched = file => { try { return fs.statSync(file).mtimeMs } catch { return 0 } }
const parse = line => { try { return JSON.parse(line) } catch { return undefined } }
// What a person sent: not a tool's result, a hidden note, a notice, a summary or a program's own call.
const isAsk = j => {
  if (j.type !== 'user' || j.isMeta || j.isSidechain || j.isCompactSummary || j.turnOrigin === 'sdk') return false
  const c = j.message?.content
  if (Array.isArray(c) && c.some(b => b?.type === 'tool_result')) return false
  const text = (typeof c === 'string' ? c : Array.isArray(c) ? c.map(b => b?.text ?? '').join(' ') : '').replace(/^(\s*<system-reminder>[\s\S]*?<\/system-reminder>)+/, '').trim()
  return !!text && !/^(<[a-z]|\[Request interrupted|Caveat:|This session is being continued)/i.test(text)
}
// A helper's own steps: when it worked, and what each cost.
const helpersOf = (dir, from) => list(dir).filter(f => f.name.endsWith('.jsonl') && touched(path.join(dir, f.name)) >= from).map(f => {
  const steps = new Map(); let a = Infinity, b = 0
  for (const line of linesOf(path.join(dir, f.name))) {
    if (!line.includes('"usage"')) continue
    const j = parse(line), at = Date.parse(j?.timestamp), usd = j?.type === 'assistant' && j.message?.usage ? usdOf(String(j.message.model), j.message.usage) : undefined
    if (!usd || !at) continue
    steps.set(String(j.message.id || j.uuid), usd); a = Math.min(a, at); b = Math.max(b, at)
  }
  return { a, b, steps }
}).filter(h => h.steps.size)
const main = () => {
  let log; try { log = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) } catch { log = {} }
  const since = n(log?.since) || Date.now(), from = since - MONTH, counted = new Set()
  const out = { since, before: SIZES.concat(0).map(() => ({ n: 0, usd: 0, sec: 0 })), now: SIZES.concat(0).map(() => ({ n: 0, usd: 0, sec: 0 })) }
  for (const d of list(root)) if (d.isDirectory()) for (const f of list(path.join(root, d.name))) {
    const file = path.join(root, d.name, f.name), chat = f.name.slice(0, -6)
    if (!f.name.endsWith('.jsonl') || touched(file) < from) continue
    const spans = Array.isArray(log?.chats?.[chat]) ? log.chats[chat] : [], helpers = helpersOf(path.join(root, d.name, chat, 'subagents'), from), jobs = []
    let job, last = 0
    for (const line of linesOf(file)) {
      if (!line.includes('"timestamp"')) continue
      const j = parse(line), at = Date.parse(j?.timestamp)
      if (!at || j.isSidechain || (j.type !== 'user' && j.type !== 'assistant')) continue
      if (isAsk(j)) { jobs.push(job = { at, end: at, ms: 0, steps: new Map() }); last = at; continue }
      if (!job) continue
      // Time counts up to Claude's last step: what comes after it is the person's own.
      if (at > last) {
        const worked = Math.max(0, ...helpers.map(h => Math.min(h.b, at) - Math.max(h.a, last)))
        job.wait = (job.wait ?? 0) + Math.max(Math.min(at - last, WAIT), worked); last = at
      }
      const usd = j.type === 'assistant' && j.message?.usage ? usdOf(String(j.message.model), j.message.usage) : undefined
      if (!usd) continue
      // One reply can take several lines; the last one has its full count.
      job.steps.set(String(j.message.id || j.uuid), usd); job.ms += job.wait ?? 0; job.wait = 0; job.end = at
    }
    jobs.forEach((x, k) => {
      const until = jobs[k + 1]?.at ?? Infinity
      for (const h of helpers) if (h.a >= x.at && h.a < until) for (const [id, usd] of h.steps) x.steps.set(id, usd)
      // A forked or reopened chat repeats old replies: counted once.
      let usd = 0, steps = 0
      for (const [id, c] of x.steps) if (!counted.has(id)) { counted.add(id); usd += c; steps++ }
      if (!steps || x.at < from) return
      const on = spans.some(s => x.end >= s[0] - SLACK && x.at <= s[1] + SLACK), side = x.at < since - SLACK && !on ? out.before : on ? out.now : undefined
      if (!side) return
      const s = side[steps <= SIZES[0] ? 0 : steps <= SIZES[1] ? 1 : 2]
      s.n++; s.usd += usd; s.sec += x.ms / 1000
    })
  }
  // What Autopilot's own model checks cost is part of its side, shared out over its messages.
  const all = out.now.reduce((a, s) => a + s.n, 0)
  for (const s of out.now) if (all) s.usd += (n(log?.checks) * s.n) / all
  return out
}
console.log(JSON.stringify(main()))
