// Update, the way a phone does it: press, wait, done. It must work on a computer with nothing but the Claude app: no terminal,
// no `claude` command and no git (a Mac comes without git, and an app opened from the Dock does not see what the terminal sees).
import * as L from './logic'

type Run = { exitCode: number; stdout: string; stderr: string }
// What it needs of the computer, handed over by register.tsx (the engine keeps its own interface inside the module that registers).
export type Host = {
  home: string // the folder that holds .claude
  cfg: string // Claude Code's own folder, normally home/.claude
  run: (argv: string[], init: { cwd?: string; timeoutMs: number }) => Promise<Run>
  read: (path: string) => Promise<string>
  write: (path: string, text: string) => Promise<unknown>
  remove: (path: string) => Promise<unknown>
}

const ID = 'autopilot@autopilot'
// Where a copy fetched without git lives, one folder a version: the installed copy is read from it, so it is never written over while in use.
const FETCHED = 'autopilot-download'

// The folder with Autopilot's own records, beside the plugin's versions and shared by every chat. A fetched copy uses the same one, so an update never loses them.
export const recordsDir = (root: string) =>
  `${root.replace(/[\\/]+[^\\/]+[\\/]*$/, '').replace(new RegExp(`([\\\\/])${FETCHED}$`), '$1cache/autopilot/autopilot')}/autopilot`

// The program this chat runs in: the parent of any command it starts. -ww: ps cuts a long line, and the Mac app's path is long.
// Failing that, the copy the Mac app keeps in its own folder.
const OWN_WIN = ['powershell', '-NoProfile', '-Command', '(Get-Process -Id (Get-CimInstance Win32_Process -Filter "ProcessId=$PID").ParentProcessId).Path']
export const OWN_SH = [
  'p=$(readlink "/proc/$PPID/exe" 2>/dev/null || ps -ww -o comm= -p "$PPID" 2>/dev/null)',
  'case "$p" in */claude) [ -x "$p" ] && { echo "$p"; exit 0; };; esac',
  'find "$HOME/Library/Application Support/Claude/claude-code" -type f -name claude -perm -u+x -print0 2>/dev/null | xargs -0 ls -t 2>/dev/null | head -n 1',
].join('\n')
const isClaude = (path: string) => /[\\/]claude(\.exe)?$/.test(path) // "Claude" with a capital is the app's own window, not the program
let own: Promise<string> | undefined // it stays the same as long as this chat runs

// `claude <args>`, run by the very program this chat runs in: it is there on every computer, and it is the right version. The command by name comes after it.
export const claudeCli = async ({ home, run }: Pick<Host, 'home' | 'run'>, ...args: string[]): Promise<Run> => {
  const parent = /^[A-Za-z]:/.test(home) ? OWN_WIN : ['sh', '-c', OWN_SH]
  own ??= run(parent, { timeoutMs: 30_000 }).then(r => r.stdout.trim(), () => '')
  const mine = await own
  let last: unknown
  for (const exe of [...(isClaude(mine) ? [mine] : []), 'claude', `${home}/.local/bin/claude`, `${home}/.local/bin/claude.exe`]) {
    try {
      return await run([exe, ...args], { timeoutMs: 180_000 })
    } catch (err) {
      last = err
      if (!/ENOENT|EACCES|not found|failed to start/i.test(String((err as Error)?.message ?? err))) throw err
    }
  }
  throw last
}

// Installs `target` or newer, whatever this copy is and however it came here, and resolves once Claude Code itself lists it as installed.
// First the usual road (Claude Code clones the repository); then the same from scratch, for a copy pinned to an old version or stuck on it; and where
// there is no git, the files are fetched as one archive and installed from that folder. Rejects with what went wrong; the copy in use is untouched until the end.
export const installNewest = async (host: Host, target: string, step: (label: string) => Promise<unknown> | void) => {
  const { cfg } = host
  const went: string[] = []
  const cli = async (...args: string[]) => {
    const r: Run = await claudeCli(host, 'plugin', ...args).catch(err => ({ exitCode: 1, stdout: '', stderr: String((err as Error)?.message ?? err) }))
    const out = `${r.stderr}\n${r.stdout}`.trim()
    if (r.exitCode !== 0) went.push(`${args.slice(0, 2).join(' ')}: ${out.slice(0, 300)}`)
    return { ok: r.exitCode === 0, out, stdout: r.stdout }
  }
  // What Claude Code says is installed; undefined where it cannot say (an older one), '' for not installed.
  const installed = async () => {
    const r = await claudeCli(host, 'plugin', 'list', '--json').catch(() => undefined)
    try {
      const list = JSON.parse(r!.stdout.slice(r!.stdout.indexOf('['))) as { id?: string; version?: string }[]
      return list.filter(p => p.id === ID).map(p => String(p.version)).reduce((a, b) => (a && !L.newer(b, a) ? a : b), '')
    } catch { return undefined }
  }
  const reached = (v: string | undefined) => !!v && !L.newer(target, v)
  const install = async () => {
    await step('Installing…')
    let u = await cli('update', ID)
    if (!u.ok && /not installed|not found/i.test(u.out)) u = await cli('install', ID)
    const v = await installed()
    // A copy that can't move reports success while staying put: that is no update.
    return v === undefined ? u.ok && !/already at the latest/i.test(u.out) : reached(v)
  }

  if (reached(await installed())) return // another chat was faster: only the restart is left

  // 1. The usual road.
  const file = `${cfg}/settings.json`
  const settings = String((await host.read(file).catch(() => '')) ?? '')
  await step('Downloading…')
  let got = { ok: true, out: '' }
  if (L.pinnedTag(settings) === undefined) {
    got = await cli('marketplace', 'update', 'autopilot')
    if (got.ok && (await install())) return
  }
  // 2. From scratch: no old version named, and GitHub as the source. Without git, or offline, the clone just failed and would again.
  if (!/clon|git' not found|git is not|xcode/i.test(got.out)) {
    await step('Downloading…')
    const free = L.pinSource(settings)
    if (free !== settings) await host.write(file, free)
    const added = await cli('marketplace', 'add', L.AP_REPO)
    if (!added.ok && free !== settings) await host.write(file, settings) // nothing changed: the copy you have stays as it was
    if (added.ok && (await install())) return
  }
  // 3. Without git. curl and tar come with every Mac, with Windows and with nearly every Linux.
  await step('Downloading…')
  const dir = `${cfg}/plugins/${FETCHED}/${target}`
  const tool = async (...argv: string[]) => {
    const r: Run = await host.run(argv, { cwd: dir, timeoutMs: 180_000 }).catch(err => ({ exitCode: 1, stdout: '', stderr: String((err as Error)?.message ?? err) }))
    if (r.exitCode !== 0) went.push(`${argv[0]}: ${(r.stderr || r.stdout).trim().slice(0, 300)}`)
    return r.exitCode === 0
  }
  await host.write(`${dir}/.fetched`, `${target}\n`) // makes the folder
  if (!(await tool('curl', '-fsSL', '--retry', '2', '-o', 'autopilot.tgz', `https://codeload.github.com/${L.AP_REPO}/tar.gz/refs/heads/main`))) throw new Error(`offline: ${went.join(' | ')}`)
  if (await tool('tar', '-xzf', 'autopilot.tgz', '--strip-components=1')) {
    await host.remove(`${dir}/autopilot.tgz`).catch(() => undefined)
    const version = await host.read(`${dir}/.claude-plugin/plugin.json`).then(t => String(JSON.parse(t).version ?? '')).catch(() => '')
    if (!reached(version)) went.push(`the download holds "${version}"`)
    else if ((await cli('marketplace', 'add', dir)).ok && (await install())) return
  }
  throw new Error(went.join(' | ') || 'still on the old version')
}
