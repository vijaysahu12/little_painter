#!/bin/bash
cd "$(dirname "$0")"
rm -f build_all.log
./build_play.command
./build_ios.command
ADB="$HOME/Library/Android/sdk/platform-tools/adb"
{
echo "== phone test =="; "$ADB" devices
if "$ADB" get-state 2>/dev/null | grep -q device; then
  "$ADB" shell am force-stop com.littlepainter.kids; "$ADB" shell monkey -p com.littlepainter.kids 1 >/dev/null 2>&1; sleep 4
  "$ADB" exec-out screencap -p > phone_start.png
  "$ADB" shell input tap 1400 560; sleep 2      # Games
  "$ADB" shell input tap 1080 600; sleep 2      # Colour Sort card
  "$ADB" exec-out screencap -p > phone_levels.png
  "$ADB" shell input tap 190 260; sleep 2       # Level 1
  "$ADB" shell input tap 1000 600; sleep 1      # pick first tube
  "$ADB" exec-out screencap -p > phone_sort.png
fi
echo "== all done =="
} > build_all.log 2>&1
