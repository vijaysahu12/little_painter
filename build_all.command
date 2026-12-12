#!/bin/bash
cd "$(dirname "$0")"
rm -f build_all.log
./build_play.command
./build_ios.command
ADB="$HOME/Library/Android/sdk/platform-tools/adb"
{
echo "== phone test =="; "$ADB" devices
if "$ADB" get-state 2>/dev/null | grep -q device; then
  "$ADB" shell dumpsys package com.littlepainter.kids | grep -E "versionName" | head -1
  "$ADB" shell am force-stop com.littlepainter.kids; "$ADB" shell am start -n com.littlepainter.kids/.MainActivity; sleep 5
  "$ADB" shell input tap 1400 560; sleep 2
  "$ADB" shell input tap 1080 600; sleep 2
  "$ADB" shell input tap 190 260; sleep 2
  "$ADB" shell input tap 1000 600; sleep 1
  "$ADB" shell input tap 1340 600; sleep 0.55
  "$ADB" exec-out screencap -p > phone_pour.png
  sleep 2
  "$ADB" exec-out screencap -p > phone_sort.png
fi
echo "== all done =="
} > build_all.log 2>&1
