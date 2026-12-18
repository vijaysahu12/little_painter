#!/bin/bash
# stops the voice recording that voice_record.command started from this folder
cd "$(dirname "$0")"
{
  date
  for p in $(pgrep -f 'tools/voice/generate.py'); do
    if lsof -a -p "$p" -d cwd -Fn | grep -qx "n$(pwd -P)"; then
      echo "stopping $p: $(ps -p "$p" -o command= | cut -c1-120)"; kill "$p"
    fi
  done
  sleep 3
  pgrep -f 'tools/voice/generate.py' >/dev/null && echo "STILL RUNNING" || echo "recording stopped"
} > voice_stop.log 2>&1
