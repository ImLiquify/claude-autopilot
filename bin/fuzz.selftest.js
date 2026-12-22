// Random checks of the bin scripts: node bin/fuzz.selftest.js [rounds]
// 1. lines.js against a whole-file split, with tiny chunks so every chunk and line-cap edge is hit.
// 2. clean.js on random home folders full of broken, empty and odd files: it must answer or fail with a plain message, never crash.
// 3. lifetime.js on random logs against a count done the simple way.
// 4. steps.js on random chats against a sum done the simple way, and its prices against the ones in hooks/logic.ts.
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), assert = require('assert')
const { execFileSync, spawnSync } = require('child_process')

let seed = 20261207
const R = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const int = (a, b) => a + Math.floor(R() * (b - a + 1))
const pick = xs => xs[int(0, xs.length - 1)]
const ROUNDS = Number(process.argv[2] || 300)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'apfuzz-'))
let checks = 0

// ---------- 1. lines.js with small pieces
const src = fs.readFileSync(path.join(__dirname, 'lines.js'), 'utf8')
const loadLines = (chunk, max) => {
  const code = src.replace(/const CHUNK = [^,]+, LINE_MAX = [^\n]+/, `const CHUNK = ${chunk}, LINE_MAX = ${max}`)
  assert.notStrictEqual(code, src, 'the chunk sizes could not be set')
  const mod = { exports: {} }
  vm.runInNewContext(code, { require, module: mod, Buffer })
  return mod.exports.linesOf
}
const PIECES = ['a', 'xyz', '{"k":1}', 'é', '日本', '😀', '\r', '\n', '\n', '\r\n', ' ', '\t', '\0']
for (let r = 0; r < ROUNDS * 10; r++) {
  const chunk = int(1, 9), max = int(1, 40)
  const linesOf = loadLines(chunk, max)
  const text = Array.from({ length: int(0, 60) }, () => pick(PIECES)).join('')
  const f = path.join(tmp, 'l.txt')
  fs.writeFileSync(f, text)
  const got = [...linesOf(f)]
  // Expected: split on \n, the trailing empty piece dropped, each line cut to its first `max` bytes.
  const want = text.split('\n').map(l => Buffer.from(l, 'utf8').subarray(0, max).toString('utf8'))
  if (text.endsWith('\n') || text === '') want.pop()
  assert.deepStrictEqual(got, want, `lines differ for ${JSON.stringify(text)} chunk ${chunk} max ${max}`)
  checks++
}
assert.deepStrictEqual([...loadLines(4, 8)(path.join(tmp, 'missing.txt'))], [], 'a missing file has no lines')

// ---------- 2. clean.js on random homes
const junk = () => pick(['', 'null', '[]', '{}', '"text"', '42', '{', '{"a":', 'not json at all', '\u0000\u0001', '{"plugins":null}', '{"plugins":[]}', '{"plugins":{"x@y":{}}}', '{"plugins":{"x@y":[null,{"installPath":7}]}}',
  '{"enabledPlugins":null,"hooks":"x"}', '{"enabledPlugins":[1,2],"hooks":{"Stop":[null,{"hooks":[null,{}]}]}}', '{"enabledPlugins":{"a@b":true,"c@d":1,"autopilot@x":true},"hooks":{"Stop":{"hooks":[]}}}',
  '{"mcpServers":null,"projects":{"p":null,"q":{"mcpServers":["x"]}}}', '{"mcpServers":{"a b":{},"":{}}}', '["skill:x", 5, null, {"a":1}]', '{"0":"skill:x"}'])
const logLine = () => pick([
  '', 'garbage', '{', '{"type":"assistant","message":{"usage":{"input_tokens":"x"}}}',
  `{"type":"assistant","timestamp":"${new Date(Date.now() - int(0, 40) * 864e5).toISOString()}","message":{"usage":{"input_tokens":${int(0, 9e4)},"cache_read_input_tokens":${int(0, 9e4)}}}}`,
  '{"cwd":"C:\\\\x\\\\y"}', '{"cwd":"\\u12"}', '{"cwd":"\\q"}', '{"cwd":"' + '\\\\'.repeat(int(1, 5)) + '"}', '{"timestamp":"not a date","message":{"content":"<command-name>/x</command-name>"}}',
  '"skill":"a","skill":"b"', '"name":"mcp__srv__tool"', '"file_path":"C:\\\\skills\\\\s\\\\SKILL.md"', '<command-name></command-name>', 'x'.repeat(int(0, 3000)),
])
const put = (p, t) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t) }
const clean = (home, ...a) => spawnSync('node', [path.join(__dirname, 'clean.js'), ...a], { env: { ...process.env, CLEAN_HOME: home }, encoding: 'utf8' })
const CRASH = /TypeError|ReferenceError|RangeError|SyntaxError|is not (a function|iterable)|Cannot read prop|undefined is not/
for (let r = 0; r < ROUNDS; r++) {
  const home = path.join(tmp, `h${r}`), c = path.join(home, '.claude')
  if (R() < 0.9) put(path.join(c, 'settings.json'), junk())
  if (R() < 0.7) put(path.join(c, 'plugins', 'installed_plugins.json'), junk())
  if (R() < 0.6) put(path.join(home, '.claude.json'), junk())
  if (R() < 0.5) put(path.join(c, 'autopilot', 'clean-off.json'), junk())
  if (R() < 0.5) put(path.join(c, 'CLAUDE.md'), pick(['', '@missing.md\n@~/nope\n', '~/.claude/skills/ghost/SKILL.md', 'x'.repeat(20000), '@' + 'a'.repeat(300)]))
  for (let i = int(0, 4); i > 0; i--) {
    const d = path.join(c, 'skills', pick(['s1', 's 2', 'ü', 'x.y', '-z']))
    if (R() < 0.8) put(path.join(d, 'SKILL.md'), pick(['', '---\n---', '---\nname: n\ndescription: d\n---', '---\nname:\n---', 'no front matter', '---\nname: "q\ndescription: |\n  long\n---']))
    else fs.mkdirSync(d, { recursive: true })
  }
  if (R() < 0.3) put(path.join(c, 'skills', 'afile'), 'not a folder')
  for (const dir of ['agents', 'commands']) if (R() < 0.3) put(path.join(c, dir, `${pick(['a', 'b c'])}.md`), 'x')
  for (let i = int(0, 4); i > 0; i--) put(path.join(c, 'projects', pick(['p', 'q', 'r s']), pick(['a.jsonl', 'agent-b.jsonl', 'subagents/c.jsonl', 'memory/MEMORY.md', 'x.txt'])), Array.from({ length: int(0, 30) }, logLine).join(pick(['\n', '\r\n'])))
  for (const args of [['scan'], ['scan', 'lean']]) {
    const o = clean(home, ...args)
    assert.ok(!CRASH.test(o.stderr), `clean ${args.join(' ')} crashed in ${home}: ${o.stderr}`)
    if (o.status === 0) { const j = JSON.parse(o.stdout); assert.ok(Array.isArray(j.items) && Array.isArray(j.notes) && j.stats) }
    else assert.ok(o.stderr.trim(), 'a failure says why')
    checks++
  }
  for (const args of [['off', JSON.stringify(['skill:s1', 'plugin:a@b'])], ['restore'], ['delete', JSON.stringify(['skill:s1'])], ['forget', '["skill:s1"]'], ['off', '{bad'], ['off', '["../x"]'], ['nope']]) {
    const o = clean(home, ...args)
    assert.ok(!CRASH.test(o.stderr) || /JSON|Unexpected token|bad ids/.test(o.stderr) && args[1] === '{bad', `clean ${args.join(' ')} crashed in ${home}: ${o.stderr}`)
    if (o.status === 0) JSON.parse(o.stdout)
    checks++
  }
}

// ---------- 3. lifetime.js against a simple count
for (let r = 0; r < Math.ceil(ROUNDS / 3); r++) {
  const home = path.join(tmp, `life${r}`), c = path.join(home, '.claude')
  const since = R() < 0.3 ? undefined : new Date(Date.now() - int(0, 10) * 864e5).toISOString().slice(0, 10)
  const usage = R() < 0.3 ? {} : { m: { inputTokens: int(0, 1e6), outputTokens: int(0, 1e5) }, n: { cacheReadInputTokens: int(0, 1e7) } }
  if (R() < 0.8) put(path.join(c, 'stats-cache.json'), R() < 0.1 ? '{' : JSON.stringify({ lastComputedDate: since, modelUsage: usage }))
  const lines = []
  for (let i = int(0, 40); i > 0; i--) {
    const ts = new Date(Date.now() - int(0, 12) * 864e5).toISOString()
    const id = pick(['m1', 'm2', 'm3', '', `m${i}`])
    lines.push(R() < 0.2 ? pick(['', 'junk', '{"usage":1}', '{"message":{"usage":{}}}']) : JSON.stringify({ timestamp: ts, requestId: id ? 'r' : undefined, message: { id: id || undefined, usage: { input_tokens: int(0, 500), output_tokens: int(0, 50), cache_read_input_tokens: int(0, 5000) } } }))
  }
  const text = lines.join('\n')
  put(path.join(c, 'projects', 'p', 'a.jsonl'), text)
  const o = spawnSync('node', [path.join(__dirname, 'lifetime.js')], { env: { ...process.env, USERPROFILE: home, HOME: home }, encoding: 'utf8' })
  assert.strictEqual(o.status, 0, `lifetime failed: ${o.stderr}`)
  // The simple way: every reply after the cache's day, once per id.
  let stats = {}; try { stats = JSON.parse(fs.readFileSync(path.join(c, 'stats-cache.json'), 'utf8')) } catch {}
  let want = Object.values(stats.modelUsage || {}).reduce((n, m) => n + (m.inputTokens || 0) + (m.outputTokens || 0) + (m.cacheReadInputTokens || 0) + (m.cacheCreationInputTokens || 0), 0)
  const day = stats.lastComputedDate || '', seen = new Set()
  for (const l of text.split('\n')) {
    let j; try { j = JSON.parse(l) } catch { continue }
    const u = j?.message?.usage
    if (!u || typeof u !== 'object' || !j.timestamp || j.timestamp.slice(0, 10) <= day) continue
    const id = (j.message.id || '') + (j.requestId || '')
    if (id && seen.has(id)) continue
    seen.add(id)
    want += (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0)
  }
  assert.strictEqual(Number(o.stdout.trim()), want, `lifetime count in ${home}`)
  checks++
}

// ---------- 4. steps.js against a simple sum
const table = (file, name) => { const m = new RegExp(`const ${name}[^=]*= (\\{[^\\n]*\\})`).exec(fs.readFileSync(file, 'utf8')); assert(m, `${name} not found in ${file}`); return vm.runInNewContext(`(${m[1]})`) }
const mine = table(path.join(__dirname, 'steps.js'), 'PRICE'), logic = path.join(__dirname, '..', 'hooks', 'logic.ts')
const price = table(logic, 'PRICE'), reread = table(logic, 'REREAD')
for (const f of ['haiku', 'sonnet', 'opus', 'fable']) { assert.deepStrictEqual([...mine[f]], [...price[f], reread[f]], `prices of ${f} differ between steps.js and logic.ts`); checks++ }
const MODELS = ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5', 'claude-fable-5-2']
const usage = () => { const u = { input_tokens: int(1, 3000), output_tokens: int(0, 5000), cache_read_input_tokens: int(0, 200_000), cache_creation_input_tokens: int(0, 20_000) }; if (R() < 0.5) u.cache_creation = { ephemeral_5m_input_tokens: int(0, u.cache_creation_input_tokens) }; return u }
const costs = (model, u) => {
  const f = /opus|sonnet|haiku|fable/.exec(model)[0], [inp, out] = price[f], five = u.cache_creation?.ephemeral_5m_input_tokens || 0
  const usd = (u.input_tokens * inp + u.output_tokens * out + u.cache_read_input_tokens * inp * reread[f] + five * inp * 1.25 + (u.cache_creation_input_tokens - five) * inp * 2) / 1e6
  return f === 'haiku' && u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens > 100_000 ? usd * 5 : usd
}
for (let r = 0; r < Math.ceil(ROUNDS / 6); r++) {
  const home = path.join(tmp, `steps${r}`), now = Date.now(), since = now - 10 * 864e5, zero = () => [0, 1, 2].map(() => ({ n: 0, usd: 0, sec: 0 }))
  const chats = {}, want = { before: zero(), now: zero() }, noLog = R() < 0.1
  for (const chat of ['a', 'b', 'c']) {
    const program = chat === 'c' // a program's own calls: on neither side
    const lines = [], spans = []
    const row = (type, at, more) => lines.push(JSON.stringify({ type, timestamp: new Date(at).toISOString(), ...more }))
    // Messages an hour or more apart, each with its own steps, results of tools, notices and perhaps a helper.
    let t = now - int(12, 45) * 864e5 - 18e5, at = 0 // half an hour off whole days, so none falls right on the 30-day edge
    for (let k = 0; t < now - 864e5; k++, t = at + int(60, 90 * 60) * 6e4) { // counted from the last step: messages do not overlap
      const on = !noLog && t >= since && R() < 0.6
      row('user', t, { message: { content: R() < 0.5 ? 'do this' : [{ type: 'text', text: '<system-reminder>x</system-reminder> do this' }] }, ...(program && { turnOrigin: 'sdk' }) })
      let sec = 0, usd = 0, gap = 0
      at = t
      const n = R() < 0.1 ? 0 : pick([int(1, 5), int(6, 24), int(25, 30)]), helped = n > 1 && R() < 0.3, from = t + 1000, to = from + int(1, 20) * 6e4
      const go = ms => { const a = at; at += ms; gap += Math.max(Math.min(ms, 180_000), helped ? Math.min(to, at) - Math.max(from, a) : 0) }
      if (helped) {
        const rows = [from, to].map((h, q) => { const u = usage(); usd += costs(MODELS[1], u); return JSON.stringify({ type: 'assistant', timestamp: new Date(h).toISOString(), isSidechain: true, message: { id: `h${chat}${k}-${q}`, model: MODELS[1], usage: u } }) })
        put(path.join(home, '.claude', 'projects', 'p', chat, 'subagents', `agent-${k}.jsonl`), rows.join('\n'))
      }
      for (let i = 0; i < n; i++) {
        go(int(1, 400) * 1000); sec += gap / 1000; gap = 0
        const model = pick(MODELS), u = usage(); usd += costs(model, u)
        for (let q = int(1, 3); q > 0; q--) row('assistant', at, { message: { id: `${chat}${k}-${i}`, model, usage: u } }) // one reply, several lines
        if (R() < 0.5) { go(int(1, 90) * 1000); row('user', at, { message: { content: [{ type: 'tool_result', content: 'ok' }] } }) }
        if (R() < 0.1) { go(1000); row('user', at, pick([{ message: { content: '<task-notification>x' } }, { isMeta: true, message: { content: 'note' } }])) }
        if (R() < 0.1) lines.push(pick(['', 'junk', '{"type":"assistant","usage":1,"timestamp":"x"}']))
      }
      if (on && n) spans.push([t, at])
      const old = t < (noLog ? now : since), steps = n + (helped ? 2 : 0)
      if (program || !n || t < (noLog ? now : since) - 30 * 864e5 || (!old && !on)) continue
      const w = (old ? want.before : want.now)[steps <= 5 ? 0 : steps <= 24 ? 1 : 2]
      w.n++; w.usd += usd; w.sec += sec
    }
    if (spans.length) chats[chat] = spans
    put(path.join(home, '.claude', 'projects', 'p', `${chat}.jsonl`), lines.join('\n'))
  }
  const checked = R() < 0.5 ? 0 : R(), all = want.now.reduce((a, w) => a + w.n, 0)
  for (const w of want.now) if (all) w.usd += (checked * w.n) / all
  if (!noLog) put(path.join(home, 'on.json'), JSON.stringify({ since, checks: checked, chats }))
  const o = spawnSync('node', [path.join(__dirname, 'steps.js'), path.join(home, 'on.json')], { env: { ...process.env, USERPROFILE: home, HOME: home }, encoding: 'utf8' })
  assert.strictEqual(o.status, 0, `steps failed: ${o.stderr}`)
  const got = JSON.parse(o.stdout)
  for (const side of ['before', 'now']) want[side].forEach((w, k) => {
    assert.strictEqual(got[side][k].n, w.n, `messages, ${side} ${k}, in ${home}`)
    for (const f of ['usd', 'sec']) assert(Math.abs(got[side][k][f] - w[f]) < 0.01, `${f}, ${side} ${k}, in ${home}: ${got[side][k][f]} not ${w[f]}`)
  })
  checks++
}

if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true })
console.log(`bin fuzz passed: ${checks} checks`)
