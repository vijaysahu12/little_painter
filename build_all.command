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
  "$ADB" shell input tap 650 560; sleep 2
  "$ADB" exec-out screencap -p > phone_abc.png
  "$ADB" shell input tap 200 960; sleep 2
  "$ADB" shell input tap 800 300; sleep 3
  "$ADB" shell input swipe 1071 331 1191 211 500
  "$ADB" shell input swipe 1191 215 1191 600 900; sleep 1
  "$ADB" exec-out screencap -p > phone_num.png
fi
echo "== all done =="
} > build_all.log 2>&1
