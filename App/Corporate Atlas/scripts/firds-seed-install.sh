#!/bin/bash
# MA-SEP-003 — install the weekly FIRDS seed LaunchAgent.
#
# Writes ~/Library/LaunchAgents/com.meridianatlas.firds-weekly-seed.plist
# and loads it. Fires firds-local-seed.mjs weekly, comfortably after ESMA's
# ~09:00 CET/CEST Sunday FULINS_C publish window.
#
# Schedule reasoning (checked live, not assumed — Spec Requirement 6 /
# Change Request explicitly require this): this machine's local timezone is
# BST/GMT (UK), confirmed via `date`. The UK is consistently 1 hour behind
# the CET/CEST zone year-round (both the UK and the EU shift their own DST
# on the same calendar dates), so a local fire time of 11:00 UK time is
# always ~12:00 CET/CEST — a solid ~3 hour buffer past the ~09:00 CET/CEST
# publish window regardless of season. Sunday = Weekday 0 in launchd's
# StartCalendarInterval.
#
# Idempotent: safe to re-run. If the LaunchAgent is already loaded, this
# unloads it first (ignoring "not found" errors) before writing a fresh
# plist and reloading — matches the "uninstall and reinstall cleanly"
# acceptance criterion in the Spec/Build Brief.
#
# PATH fix (2026-08-22, claude/Escalation_LaunchAgent_TCC_Permission.md
# "Update 2026-08-22"): launchd runs jobs with a bare
# /usr/bin:/bin:/usr/sbin:/sbin PATH that does not include the directory
# node/npx/wrangler actually live in on this machine — the seed script's
# `npx wrangler ...` subprocess calls fail with `spawnSync npx ENOENT`
# without this. Baked into the plist template below (EnvironmentVariables)
# so a future reinstall via this script doesn't silently regress and drop
# the fix again.

# MA-DEC-OPS.JOBS (JOB-01 / F3, F6): the agent now runs scripts/firds-local-seed.mjs (Ops ledger
# reporting + bounded counting) instead of ../firds-local-seed.mjs, and sets OPS_TRIGGER=launchd so a
# scheduled fire claims its Sunday slot. Re-running THIS script is the go-live switch for that code
# (claude/packets/MA-DEC-OPS.JOBS_Runbook.md). Rollback: SEED_SCRIPT_REL=firds-local-seed.mjs ./firds-seed-install.sh
# reinstalls the agent on the old file. Ops reporting needs ~/.meridian-secrets/firds-ops-ingest.env
# (OPS_INGEST_URL, OPS_EMITTER=firds-local, OPS_INGEST_KEY); without it the seed runs unreported (one warning).

set -euo pipefail

LABEL="com.meridianatlas.firds-weekly-seed"
PLIST_PATH="$HOME/Library/LaunchAgents/${LABEL}.plist"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CORP_ATLAS_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
# Relative to CORP_ATLAS_DIR (the agent cd's there). Default: the MA-DEC-OPS.JOBS seed.
SEED_SCRIPT_REL="${SEED_SCRIPT_REL:-scripts/firds-local-seed.mjs}"
SEED_SCRIPT="$CORP_ATLAS_DIR/$SEED_SCRIPT_REL"
LOG_DIR="$CORP_ATLAS_DIR/logs"
SECRETS_DIR="${MERIDIAN_SECRETS_DIR:-$HOME/.meridian-secrets}"
OPS_ENV_FILE="$SECRETS_DIR/firds-ops-ingest.env"

if [ ! -f "$SEED_SCRIPT" ]; then
  echo "ERROR: seed script not found at $SEED_SCRIPT" >&2
  exit 1
fi
if [ "$SEED_SCRIPT_REL" = "scripts/firds-local-seed.mjs" ]; then
  for lib in lib/ops-outbox.mjs lib/local-slot.mjs; do
    if [ ! -f "$CORP_ATLAS_DIR/$lib" ]; then
      echo "ERROR: $lib not found in $CORP_ATLAS_DIR (the seed imports it)" >&2
      exit 1
    fi
  done
  # Presence only — the key is never read or printed here.
  if [ -f "$OPS_ENV_FILE" ]; then
    echo "Ops reporting: key file present ($OPS_ENV_FILE)"
  else
    echo "WARNING: $OPS_ENV_FILE not found — the seed will run, but unreported to the Ops ledger."
  fi
fi

NODE_BIN="$(command -v node || true)"

# MA-OCT-002a A4 (CR-5, spec §8.3 rule 4): wrangler is pinned in package.json
# (exact devDependency) and the runner calls node_modules/.bin/wrangler. Refuse
# when the pinned and installed versions differ, or the pinned binary is missing.
PINNED_WRANGLER="$(node -e "console.log(require('$CORP_ATLAS_DIR/package.json').devDependencies?.wrangler || '')" 2>/dev/null || true)"
INSTALLED_WRANGLER="$("$CORP_ATLAS_DIR/node_modules/.bin/wrangler" --version 2>/dev/null | tail -1 | tr -d '[:space:]' || true)"
echo "wrangler pinned:    ${PINNED_WRANGLER:-<none>}"
echo "wrangler installed: ${INSTALLED_WRANGLER:-<missing>} ($CORP_ATLAS_DIR/node_modules/.bin/wrangler)"
if [ -z "$PINNED_WRANGLER" ] || [ "$PINNED_WRANGLER" != "$INSTALLED_WRANGLER" ]; then
  echo "ERROR: wrangler version mismatch (pinned '${PINNED_WRANGLER:-none}' vs installed '${INSTALLED_WRANGLER:-missing}'). Run 'npm ci' in $CORP_ATLAS_DIR." >&2
  exit 1
fi

if [ -z "$NODE_BIN" ]; then
  echo "ERROR: 'node' not found on PATH. Install Node or adjust this script." >&2
  exit 1
fi

mkdir -p "$LOG_DIR"

# Directory node actually resolved from, first in PATH so it wins regardless
# of machine (Intel Homebrew /usr/local/bin, Apple Silicon /opt/homebrew/bin,
# nvm, etc.) — then both common Homebrew locations as a defensive fallback,
# then the standard system dirs launchd already provides.
NODE_DIR="$(dirname "$NODE_BIN")"
LAUNCHD_PATH="${NODE_DIR}:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Label:        $LABEL"
echo "Plist path:   $PLIST_PATH"
echo "Node binary:  $NODE_BIN"
echo "Seed script:  $SEED_SCRIPT ($SEED_SCRIPT_REL)"
echo "Schedule:     Sundays, 11:00 local time ($(date +%Z), UTC offset $(date +%z))"
echo "LaunchAgent PATH: $LAUNCHD_PATH"
echo ""

# Idempotent reinstall: unload first if already present (errors ignored —
# fine if it wasn't loaded).
if launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1; then
  echo "Existing LaunchAgent found — unloading before reinstall..."
  launchctl bootout "gui/$(id -u)/$LABEL" >/dev/null 2>&1 || true
fi

cat > "$PLIST_PATH" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>${LABEL}</string>
    <key>ProgramArguments</key>
    <array>
        <string>/bin/bash</string>
        <string>-c</string>
        <string>cd "${CORP_ATLAS_DIR}" &amp;&amp; "${NODE_BIN}" ${SEED_SCRIPT_REL}</string>
    </array>
    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>${LAUNCHD_PATH}</string>
        <key>OPS_TRIGGER</key>
        <string>launchd</string>
    </dict>
    <key>StartCalendarInterval</key>
    <dict>
        <key>Weekday</key>
        <integer>0</integer>
        <key>Hour</key>
        <integer>11</integer>
        <key>Minute</key>
        <integer>0</integer>
    </dict>
    <key>StandardOutPath</key>
    <string>${LOG_DIR}/firds-seed-launchd-stdout.log</string>
    <key>StandardErrorPath</key>
    <string>${LOG_DIR}/firds-seed-launchd-stderr.log</string>
</dict>
</plist>
PLIST

# launchctl bootstrap is the modern (macOS 10.11+) mechanism; fall back to
# the older `launchctl load` if bootstrap isn't available for some reason
# (per the Change Request's documented fallback).
if launchctl bootstrap "gui/$(id -u)" "$PLIST_PATH" 2>/tmp/firds-install-bootstrap-err.$$; then
  echo "Loaded via 'launchctl bootstrap'."
else
  echo "'launchctl bootstrap' failed ($(cat /tmp/firds-install-bootstrap-err.$$)), trying 'launchctl load' fallback..."
  rm -f /tmp/firds-install-bootstrap-err.$$
  launchctl load "$PLIST_PATH"
  echo "Loaded via 'launchctl load' (compatibility fallback)."
fi
rm -f /tmp/firds-install-bootstrap-err.$$

echo ""
echo "Installed and loaded. Verify with: $SCRIPT_DIR/firds-seed-status.sh"
