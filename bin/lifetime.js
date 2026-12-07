// Lifetime tokens like /usage → Stats: the CLI's stats-cache.json plus every reply logged after its last computed day.
const fs = require('fs'), path = require('path'), os = require('os')
const { linesOf } = require('./lines.js')
const root = path.join(os.homedir(), '.claude')
// Only real counts add up: a damaged file can hold text or null where a number belongs.
const n = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0)
// A new install has no stats-cache.json yet: then every logged reply is counted.
const stats = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'stats-cache.json'), 'utf8')) || {} } catch { return {} } })()
let total = Object.values((stats && typeof stats.modelUsage === 'object' && stats.modelUsage) || {}).reduce((t, m) => t + n(m?.inputTokens) + n(m?.outputTokens) + n(m?.cacheReadInputTokens) + n(m?.cacheCreationInputTokens), 0)
const since = typeof stats.lastComputedDate === 'string' ? stats.lastComputedDate : ''
const seen = new Set()
const walk = d => { for (const f of (() => { try { return fs.readdirSync(d, { withFileTypes: true }) } catch { return [] } })()) {
  const p = path.join(d, f.name)
  if (f.isDirectory()) walk(p)
  else if (f.name.endsWith('.jsonl') && (() => { try { return fs.statSync(p).mtime.toISOString().slice(0, 10) >= since } catch { return false } })()) scan(p)
} }
const scan = p => { for (const line of linesOf(p)) {
  if (!line.includes('"usage"')) continue
  let j; try { j = JSON.parse(line) } catch { continue }
  const u = j?.message?.usage
  if (!u || typeof u !== 'object' || typeof j.timestamp !== 'string' || j.timestamp.slice(0, 10) <= since) continue
  const id = String(j.message.id || '') + String(j.requestId || '')
  if (id && seen.has(id)) continue
  seen.add(id)
  total += n(u.input_tokens) + n(u.output_tokens) + n(u.cache_read_input_tokens) + n(u.cache_creation_input_tokens)
} }
walk(path.join(root, 'projects'))
console.log(total)
