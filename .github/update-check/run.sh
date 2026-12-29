#!/usr/bin/env bash
# Takes a copy of an old Autopilot to the newest one on this computer, with the installer and with the Update button's own code, with git and
# without, and never with a claude command to find. Usage: run.sh <claude program> [old version]. No sign-in is needed: nothing reaches a model.
set -u
CLAUDE="$1" OLD="${2:-0.35.2}"
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
W="$(mktemp -d)"
NEW="$(curl -fsSL https://raw.githubusercontent.com/ImLiquify/claude-autopilot/main/.claude-plugin/plugin.json | sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' | head -n 1)"
unset CLAUDECODE CLAUDE_CODE_CHILD_SESSION CLAUDE_CODE_SESSION_ID CLAUDE_CODE_EXECPATH
native() { if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else echo "$1"; fi; }
if [ "$(uname)" = Darwin ]; then
  # As the Mac app has it: deep in its own folder, a path longer than one line of ps, and nothing on PATH.
  export HOME="$W/home"
  APP="$HOME/Library/Application Support/Claude/claude-code/9.9.9/claude.app/Contents/MacOS"
  mkdir -p "$APP" "$W/nogit" "$W/git"; cp -L "$CLAUDE" "$APP/claude"; CLAUDE="$APP/claude"
  for d in /bin /usr/bin /usr/sbin /sbin; do for f in "$d"/*; do n="${f##*/}"; case "$n" in git*|claude|xcrun|xcode*) ;; *) ln -sf "$f" "$W/nogit/$n";; esac; done; done
  NOGIT="$W/nogit" GIT="/usr/bin:/bin:/usr/sbin:/sbin"
else
  NOGIT="/c/Windows/System32:/c/Windows/System32/WindowsPowerShell/v1.0" GIT="$PATH"
fi
mkdir -p "$W/mod"; cp -R "$REPO/.github/update-check/." "$W/mod/"; cp "$REPO/hooks/update.ts" "$REPO/hooks/logic.ts" "$W/mod/hooks/"
bad=0
version() { CLAUDE_CONFIG_DIR="$1" "$CLAUDE" plugin list --json | grep -A3 '"autopilot@autopilot"' | sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' | head -n 1; }
check() { local v; v="$(version "$2")"; if [ "$v" = "$NEW" ]; then echo "ok    $1: $OLD -> $v"; else echo "WRONG $1: on '$v', not $NEW"; bad=1; fi; }
old() { # a fresh folder with the old version, pinned as its installer leaves it
  CFG="$(native "$W/$1")"; mkdir -p "$W/$1"
  CLAUDE_CONFIG_DIR="$CFG" "$CLAUDE" plugin marketplace add "ImLiquify/claude-autopilot#v$OLD" >/dev/null && CLAUDE_CONFIG_DIR="$CFG" "$CLAUDE" plugin install autopilot@autopilot >/dev/null
}
for g in GIT NOGIT; do
  old "button-$g"
  PATH="${!g}" CLAUDE_CONFIG_DIR="$CFG" UPDATE_HOME="$(native "${HOME}")" UPDATE_TARGET="$NEW" "$CLAUDE" -p hi --plugin-dir "$(native "$W/mod")" </dev/null >"$W/out.txt" 2>&1
  check "the Update button, $g" "$CFG"
  cat "$W/button-$g/update-check.txt" 2>/dev/null || cat "$W/out.txt"
  old "installer-$g"
  if [ "$(uname)" = Darwin ]; then PATH="${!g}" CLAUDE_CONFIG_DIR="$CFG" bash "$REPO/install/install.sh" >"$W/out.txt" 2>&1
  else cp "$REPO/install/Install-Autopilot.cmd" "$W/i.cmd"; PATH="${!g}:$(dirname "$CLAUDE")" CLAUDE_CONFIG_DIR="$CFG" MSYS2_ARG_CONV_EXCL='*' /c/Windows/System32/cmd.exe /c "$(cygpath -w "$W/i.cmd")" </dev/null >"$W/out.txt" 2>&1; fi
  check "the installer, $g" "$CFG" || true
  [ "$bad" = 0 ] || cat "$W/out.txt"
done
exit $bad
