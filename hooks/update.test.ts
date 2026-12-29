import { expect, test } from 'claude-code/testing'

import { type Host, installNewest, OWN_SH, recordsDir } from './update'

// A pretend computer: which programs it has, and what Claude Code on it does.
type Pc = { mac?: boolean; own?: string; path?: string[]; git?: boolean; net?: boolean; have: string; github: string; pinned?: string; noList?: boolean }
const pc = (o: Pc) => {
  const s = { have: o.have, source: o.pinned ? `github#${o.pinned}` : 'github', catalog: o.have, ran: [] as string[], files: {} as Record<string, string>, steps: [] as string[] }
  const home = o.mac ? '/Users/sam' : 'C:/Users/sam'
  const settings = `${home}/.claude/settings.json`
  s.files[settings] = `{ "extraKnownMarketplaces": { "autopilot": { "source": { "source": "github", "repo": "ImLiquify/claude-autopilot"${o.pinned ? `, "ref": "${o.pinned}"` : ''} } } } }`
  const out = (exitCode: number, stdout = '', stderr = '') => ({ exitCode, stdout, stderr })
  const clone = () => o.net === false ? 'Failed to clone marketplace repository: unable to access' : o.git === false ? "Failed to clone marketplace repository: Command 'git' not found" : ''
  const host: Host = {
    home, cfg: `${home}/.claude`,
    read: async p => { if (!(p in s.files)) throw new Error(`${p} failed: ENOENT`); return s.files[p]! },
    write: async (p, t) => { s.files[p] = t },
    remove: async p => { delete s.files[p] },
    run: async (argv, init) => {
      const [exe, ...a] = argv as [string, ...string[]]
      if (exe === 'powershell' || exe === 'sh') return out(0, `${o.own ?? ''}\n`)
      if (exe === 'curl') { s.ran.push('curl'); return o.net === false ? out(6, '', 'Could not resolve host') : (s.files[`${init.cwd}/autopilot.tgz`] = 'x', out(0)) }
      if (exe === 'tar') { s.ran.push('tar'); s.files[`${init.cwd}/.claude-plugin/plugin.json`] = `{"version":"${o.github}"}`; return out(0) }
      if (exe !== o.own && !(o.path ?? []).includes(exe)) throw new Error(`$.process.run(${exe}) failed to start: ENOENT: Command '${exe}' not found`)
      const cmd = a.slice(1).join(' ')
      s.ran.push(cmd)
      if (cmd === 'list --json') return o.noList ? out(1, '', "unknown option '--json'") : out(0, `[{"id":"autopilot@autopilot","version":"${s.have}"}]`)
      if (cmd === 'marketplace update autopilot') { if (!s.source.startsWith('github')) return out(0); const no = clone(); if (no) return out(1, '', no); s.catalog = o.github; return out(0) }
      if (cmd === 'marketplace add ImLiquify/claude-autopilot') { const no = clone(); if (no) return out(1, '', no); s.source = 'github'; s.catalog = o.github; return out(0) }
      if (cmd.startsWith('marketplace add ')) { s.source = cmd.slice(16); s.catalog = o.github; return out(0) }
      if (cmd === 'update autopilot@autopilot') { if (s.have === s.catalog) return out(0, 'already at the latest version'); s.have = s.catalog; return out(0, 'updated') }
      return out(1, '', `unexpected: ${cmd}`)
    },
  }
  return { host, s, settings, go: (target = o.github) => installNewest(host, target, l => { s.steps.push(l) }) }
}
const APP = '/Users/sam/Library/Application Support/Claude/claude-code/2.1.358/claude.app/Contents/MacOS/claude'

test('update: a Mac with only the Claude app, no claude command and no git', async () => {
  const c = pc({ mac: true, own: APP, git: false, have: '0.27.1', github: '0.40.0' })
  await c.go()
  expect(c.s.have).toBe('0.40.0')
  expect(c.s.source).toBe('/Users/sam/.claude/plugins/autopilot-download/0.40.0')
  expect(c.s.steps).toEqual(['Downloading…', 'Downloading…', 'Installing…'])
})

test('update: with git it stays on GitHub and downloads nothing by itself, also from a pinned copy', async () => {
  for (const pinned of [undefined, 'v0.27.1']) {
    const c = pc({ mac: true, own: APP, have: '0.27.1', github: '0.40.0', pinned })
    await c.go()
    expect(c.s.have).toBe('0.40.0')
    expect(c.s.source).toBe('github')
    expect(c.s.ran.includes('curl')).toBe(false)
    expect(c.s.files[c.settings]!.includes('"ref"')).toBe(false)
  }
})

test('update: a pinned copy without git, and a copy that came without git the last time', async () => {
  const c = pc({ mac: true, own: APP, git: false, have: '0.27.1', github: '0.40.0', pinned: 'v0.27.1' })
  await c.go()
  expect(c.s.have).toBe('0.40.0')
  c.s.have = c.s.catalog = '0.39.0'
  await c.go()
  expect(c.s.have).toBe('0.40.0')
})

test('update: offline it says so, and nothing has changed', async () => {
  const c = pc({ mac: true, own: APP, net: false, have: '0.27.1', github: '0.40.0', pinned: 'v0.27.1' })
  const before = c.s.files[c.settings]
  const why = await c.go().then(() => '', e => String((e as Error).message))
  expect(why.startsWith('offline: ')).toBe(true)
  expect(c.s.have).toBe('0.27.1')
  expect(c.s.source).toBe('github#v0.27.1')
  expect(c.s.files[c.settings]).toBe(before)
})

test('update: another chat already installed it: nothing is downloaded', async () => {
  const c = pc({ mac: true, own: APP, have: '0.40.0', github: '0.40.0' })
  await c.go()
  expect(c.s.ran).toEqual(['list --json'])
})

test('update: a Claude Code too old to list its plugins as data still updates', async () => {
  const c = pc({ mac: true, own: APP, have: '0.27.1', github: '0.40.0', noList: true })
  await c.go()
  expect(c.s.have).toBe('0.40.0')
})

test('update: a download that is not the promised version is never installed', async () => {
  const c = pc({ mac: true, own: APP, git: false, have: '0.27.1', github: '0.39.0' })
  expect(await c.go('0.40.0').then(() => 'done', e => String((e as Error).message))).toContain('the download holds "0.39.0"')
  expect(c.s.have).toBe('0.27.1')
})

test('update: records stay in one place whichever way a version was installed', () => {
  expect(recordsDir('/Users/sam/.claude/plugins/autopilot-download/0.40.0')).toBe(recordsDir('/Users/sam/.claude/plugins/cache/autopilot/autopilot/0.36.0'))
  expect(recordsDir('C:\\Users\\sam\\.claude\\plugins\\autopilot-download\\0.40.0')).toBe('C:\\Users\\sam\\.claude\\plugins\\cache/autopilot/autopilot/autopilot')
  expect(recordsDir('C:\\Users\\sam\\.claude\\autopilot-mod')).toBe('C:\\Users\\sam\\.claude/autopilot')
})

test('update: the Mac app\'s long path is never cut short', () => {
  expect(OWN_SH).toContain('ps -ww')
})
