#!/usr/bin/env bash
# Autopilot installer for Mac and Linux: run `bash install-autopilot.sh`. It installs the version below into Claude Code
# (or switches to it from the one you have), then asks you to restart Claude. "latest" means the newest.
# The Claude app is enough: it needs neither the claude command nor git.
AP_VERSION=latest
set -e
REPO=ImLiquify/claude-autopilot
CFG="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
echo "Installing Autopilot $AP_VERSION ..."
CLAUDE="$(command -v claude || true)"
if [ -z "$CLAUDE" ] && [ -x "$HOME/.local/bin/claude" ]; then CLAUDE="$HOME/.local/bin/claude"; fi
# The Mac app keeps its own copy of Claude Code: the newest one there.
if [ -z "$CLAUDE" ] && [ -d "$HOME/Library/Application Support/Claude/claude-code" ]; then
  CLAUDE="$(find "$HOME/Library/Application Support/Claude/claude-code" -type f -name claude -perm -u+x -print0 | xargs -0 ls -t | head -n 1)"
fi
if [ -z "$CLAUDE" ]; then
  echo "Claude Code was not found. Open the Claude app and start one Claude Code chat, or install it from https://claude.com/claude-code, then run this again."
  exit 1
fi
TAG=""
if [ "$AP_VERSION" != "latest" ]; then TAG="v$AP_VERSION"; fi
# A copy installed before is declared in settings.json: point it at this version (a backup is kept next to it).
FILE="$CFG/settings.json"
CHANGED=""
if [ -f "$FILE" ] && command -v perl >/dev/null 2>&1; then
  REF=""
  if [ -n "$TAG" ]; then REF=", \"ref\": \"$TAG\""; fi
  cp "$FILE" "$FILE.bak"
  CHANGED=1
  AP_NEW="{ \"source\": \"github\", \"repo\": \"$REPO\"$REF }" perl -0pi -e 's/("autopilot"\s*:\s*\{\s*"source"\s*:\s*)\{[^{}]*\}/$1$ENV{AP_NEW}/' "$FILE"
fi
# Without git: the same files as one download, installed from a folder.
fetch() {
  local base="$CFG/plugins/autopilot-download" ref="refs/heads/main" new v
  if [ -n "$TAG" ]; then ref="refs/tags/$TAG"; fi
  new="$base/new-$$"
  mkdir -p "$new" || return 1
  if curl -fsSL --retry 2 -o "$new/autopilot.tgz" "https://codeload.github.com/$REPO/tar.gz/$ref" && (cd "$new" && tar -xzf autopilot.tgz --strip-components=1); then
    rm -f "$new/autopilot.tgz"
    v="$(sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' "$new/.claude-plugin/plugin.json" | head -n 1)"
    if [ -n "$v" ]; then
      rm -rf "${base:?}/$v"
      mv "$new" "$base/$v" && "$CLAUDE" plugin marketplace add "$base/$v" && return 0
    fi
  fi
  rm -rf "$new"
  return 1
}
SRC="$REPO"
if [ -n "$TAG" ]; then SRC="$REPO#$TAG"; fi
if "$CLAUDE" plugin marketplace add "$SRC"; then
  "$CLAUDE" plugin marketplace update autopilot || true
else
  if [ -n "$CHANGED" ]; then cp "$FILE.bak" "$FILE"; fi # nothing changed: the version you had stays
  echo "Trying again without git ..."
  if ! fetch; then
    echo "Could not get Autopilot $AP_VERSION. Check your internet connection, and that the version exists: https://github.com/$REPO/releases"
    exit 1
  fi
fi
"$CLAUDE" plugin install autopilot@autopilot || true
"$CLAUDE" plugin update autopilot@autopilot
echo
if [ -n "$TAG" ]; then echo "Autopilot $AP_VERSION is installed. Restart Claude to start using it."; else echo "The newest Autopilot is installed. Restart Claude to start using it."; fi
