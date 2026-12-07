// Lifetime tokens like /usage → Stats: the CLI's stats-cache.json plus every reply logged after its last computed day.
const fs = require('fs'), path = require('path'), os = require('os')
const { linesOf } = require('./lines.js')
const root = path.join(os.homedir(), '.claude')
// A new install has no stats-cache.json yet: then every logged reply is counted.
const stats = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'stats-cache.json'), 'utf8')) } catch { return {} } })()
let total = Object.values(stats.modelUsage || {}).reduce((n, m) => n + (m.inputTokens || 0) + (m.outputTokens || 0) + (m.cacheReadInputTokens || 0) + (m.cacheCreationInputTokens || 0), 0)
const since = stats.lastComputedDate || ''
const seen = new Set()
const walk = d => { for (const f of (() => { try { return fs.readdirSync(d, { withFileTypes: true }) } catch { return [] } })()) {
  const p = path.join(d, f.name)
  if (f.isDirectory()) walk(p)
  else if (f.name.endsWith('.jsonl') && fs.statSync(p).mtime.toISOString().slice(0, 10) >= since) scan(p)
} }
const scan = p => { for (const line of linesOf(p)) {
  if (!line.includes('"usage"')) continue
  let j; try { j = JSON.parse(line) } catch { continue }
  const u = j.message && j.message.usage
  if (!u || !j.timestamp || j.timestamp.slice(0, 10) <= since) continue
  const id = (j.message.id || '') + (j.requestId || '')
  if (id && seen.has(id)) continue
  seen.add(id)
  total += (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0)
} }
walk(path.join(root, 'projects'))
console.log(total)
