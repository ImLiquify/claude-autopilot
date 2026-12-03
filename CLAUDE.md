# Autopilot mod — working rules

Priorities, in order: output quality, then token use, then quality of life. Audience: people new to Claude.

- Never commit or push without asking the owner first.
- Never use `/clear` (`/compact` is fine). Max effort comes from the mod's setting. Model changes happen in the same chat.
- Keep all settings features. No Fable (Opus is the ceiling). Users never pick models by hand.
- Do not change how the mod works without being asked.
- Tests: `claude plugin test .` and `claude plugin validate .` (a 5s timeout on a busy machine: re-run). Keep CRLF in test files.
- Live copy: `sync.ps1` copies this repo into `~/.claude/autopilot-mod`, bumps nothing. Then bump the version in `.claude-plugin/plugin.json`, run `claude plugin marketplace update kaiser-local`, `claude plugin update autopilot@kaiser-local`, restart Claude.
- Publish: commit here, push with `git -c credential.helper= -c credential.helper='!gh auth git-credential' push origin main` (ImLiquify account).
