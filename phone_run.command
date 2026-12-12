#!/bin/bash
cd "$(dirname "$0")"
ADB="$HOME/Library/Android/sdk/platform-tools/adb"
{
echo "== $(date)"; "$ADB" devices -l
if "$ADB" get-state 2>/dev/null | grep -q device; then
  "$ADB" install -r LittlePainter.apk
  "$ADB" shell dumpsys package com.littlepainter.kids | grep -E "versionName|versionCode" | head -2
  "$ADB" shell am force-stop com.littlepainter.kids; "$ADB" shell am start -n com.littlepainter.kids/.MainActivity; sleep 5
  "$ADB" exec-out screencap -p > phone_start.png
  "$ADB" shell input tap 1400 560; sleep 2
  "$ADB" shell input tap 1080 600; sleep 2
  "$ADB" exec-out screencap -p > phone_levels.png
  "$ADB" shell input tap 190 260; sleep 2
  "$ADB" shell input tap 1000 600; sleep 1
  "$ADB" exec-out screencap -p > phone_sort.png
else echo "NO_DEVICE"; fi
echo "== phone done =="
} > phone_run.log 2>&1
