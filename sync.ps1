# Copy this repo into the live mod (keeps the live marketplace.json, MORNING-REPORT.md and generated types).
$dst = Join-Path $HOME '.claude\autopilot-mod'
robocopy $PSScriptRoot $dst /E /XD .git .github docs .claude-plugin\types /XF CLAUDE.md sync.ps1 marketplace.json MORNING-REPORT.md | Out-Null
Write-Host "Synced to $dst. Bump the version, run the two plugin commands, restart Claude."
