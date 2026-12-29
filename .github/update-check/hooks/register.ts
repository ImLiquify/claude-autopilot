// Runs the mod's own updater (hooks/update.ts, copied in beside this file by run.sh) inside a real Claude Code, as the Update button does.
import type { Register } from 'claude-code'

import { installNewest } from './update'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const cfg = String(await $.env.get('CLAUDE_CONFIG_DIR'))
    const lines: string[] = []
    try {
      await installNewest({
        home: String(await $.env.get('UPDATE_HOME')), cfg,
        run: async (argv, init) => {
          const what = `${argv[0]} ${argv.slice(1).join(' ').replace(/\n/g, ' ').slice(0, 100)}`
          try {
            const r = await $.process.run(argv, init)
            lines.push(`  ${what} -> ${r.exitCode} ${/^(sh|powershell)$/.test(argv[0]!) ? r.stdout.trim() : ''}`)
            return r
          } catch (err) { lines.push(`  ${what} -> ${String(err).slice(0, 200)}`); throw err }
        },
        read: p => $.fs.read(p), write: (p, t) => $.fs.write(p, t), remove: p => $.fs.remove(p),
      }, String(await $.env.get('UPDATE_TARGET')), label => { lines.push(label) })
      lines.push('SUCCESS')
    } catch (err) { lines.push(`FAILED ${String(err)}`) }
    await $.fs.write(`${cfg}/update-check.txt`, `${lines.join('\n')}\n`)
    return next(e)
  })
}
