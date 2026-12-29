@echo off
rem Autopilot installer for Windows: double-click it. It installs the version below into Claude Code
rem (or switches to it from the one you have), then asks you to restart Claude. "latest" means the newest.
rem The Claude app is enough: it needs neither the claude command nor git.
set "AP_VERSION=latest"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = Get-Content -LiteralPath '%~f0' -Raw; Invoke-Expression ($s.Substring($s.IndexOf('#PS' + 'START') + 8))"
echo.
pause
exit /b

#PSSTART
$ErrorActionPreference = 'Stop'
$v = $env:AP_VERSION
$repo = 'ImLiquify/claude-autopilot'
Write-Host "Installing Autopilot $v ..."
$claude = (Get-Command claude -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (-not $claude -and (Test-Path -LiteralPath "$HOME\.local\bin\claude.exe")) { $claude = "$HOME\.local\bin\claude.exe" }
if (-not $claude) {
  # The Claude app keeps its own copy of Claude Code: the newest one there.
  $places = @("$env:LOCALAPPDATA\Claude-Data", "$env:APPDATA\Claude\claude-code") + @(Get-Item "$env:LOCALAPPDATA\Packages\Claude_*" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
  $claude = ($places | Where-Object { Test-Path -LiteralPath $_ } | ForEach-Object { Get-ChildItem -LiteralPath $_ -Filter claude.exe -Recurse -File -ErrorAction SilentlyContinue } | Where-Object { $_.FullName -match '\\claude-code\\' } | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
}
if (-not $claude) {
  Write-Host 'Claude Code was not found. Open the Claude app and start one Claude Code chat, or install it from https://claude.com/claude-code, then run this again.'
  return
}
$tag = if ($v -eq 'latest') { '' } else { "v$v" }
# A copy installed before is declared in settings.json: point it at this version (a backup is kept next to it).
$cfg = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $HOME '.claude' }
$file = Join-Path $cfg 'settings.json'
$changed = $false
if (Test-Path -LiteralPath $file) {
  $s = [IO.File]::ReadAllText($file)
  $ref = if ($tag) { ", ""ref"": ""$tag""" } else { '' }
  $new = [regex]::Replace($s, '("autopilot"\s*:\s*\{\s*"source"\s*:\s*)\{[^{}]*\}', { param($m) $m.Groups[1].Value + "{ ""source"": ""github"", ""repo"": ""$repo""$ref }" })
  if ($new -ne $s) { Copy-Item -LiteralPath $file "$file.bak" -Force; [IO.File]::WriteAllText($file, $new); $changed = $true }
}
$src = if ($tag) { "$repo#$tag" } else { $repo }
# Without git: the same files as one download, installed from a folder.
function Get-ApFiles {
  $base = Join-Path $cfg 'plugins\autopilot-download'
  $new = Join-Path $base "new-$PID"
  try {
    New-Item -ItemType Directory -Force $new | Out-Null
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $ref = if ($tag) { "refs/tags/$tag" } else { 'refs/heads/main' }
    $ProgressPreference = 'SilentlyContinue'
    Invoke-WebRequest -UseBasicParsing "https://codeload.github.com/$repo/zip/$ref" -OutFile "$new\autopilot.zip"
    Expand-Archive -LiteralPath "$new\autopilot.zip" -DestinationPath "$new\x"
    $from = (Get-ChildItem -LiteralPath "$new\x" -Directory | Select-Object -First 1).FullName
    $dir = Join-Path $base (Get-Content -LiteralPath "$from\.claude-plugin\plugin.json" -Raw | ConvertFrom-Json).version
    if (Test-Path -LiteralPath $dir) { Remove-Item -LiteralPath $dir -Recurse -Force }
    Move-Item -LiteralPath $from $dir
    & $claude plugin marketplace add $dir | Out-Host
    return $LASTEXITCODE -eq 0
  } catch { Write-Host $_.Exception.Message; return $false }
  finally { if (Test-Path -LiteralPath $new) { Remove-Item -LiteralPath $new -Recurse -Force -ErrorAction SilentlyContinue } }
}
& $claude plugin marketplace add $src
if ($LASTEXITCODE -eq 0) { & $claude plugin marketplace update autopilot }
else {
  if ($changed) { Copy-Item -LiteralPath "$file.bak" $file -Force } # nothing changed: the version you had stays
  Write-Host 'Trying again without git ...'
  if (-not (Get-ApFiles)) {
    Write-Host "Could not get Autopilot $v. Check your internet connection, and that the version exists: https://github.com/$repo/releases"
    return
  }
}
& $claude plugin install autopilot@autopilot
& $claude plugin update autopilot@autopilot
if ($LASTEXITCODE -ne 0) { Write-Host 'The install did not finish. Run this again; the version you had still works.'; return }
Write-Host ''
Write-Host "$(if ($tag) { "Autopilot $v" } else { 'The newest Autopilot' }) is installed. Restart Claude to start using it."
