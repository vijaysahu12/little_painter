#!/bin/bash
cd "$(dirname "$0")"
ADB=$(command -v adb || echo "$HOME/Library/Android/sdk/platform-tools/adb")
{
echo "== start $(date)"; "$ADB" devices | tail -2
"$ADB" shell input tap 757 240; sleep 2
"$ADB" exec-out screencap -p > phone_paint1.png && echo "SHOT_OK"
"$ADB" shell input keyevent KEYCODE_BACK; sleep 1
echo "== done $(date)"
} > test_phone.log 2>&1
