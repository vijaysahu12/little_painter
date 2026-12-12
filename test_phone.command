#!/bin/bash
# Installs LittlePainter.apk on the connected phone, opens it and saves phone screenshots. Log: test_phone.log
cd "$(dirname "$0")"
ADB=$(command -v adb || echo "$HOME/Library/Android/sdk/platform-tools/adb")
{
echo "== start $(date) adb=$ADB"; "$ADB" version | head -1
for i in 1 2 3 4 5 6; do "$ADB" devices | grep -q "device$" && break; sleep 3; done
"$ADB" devices -l
"$ADB" install -r LittlePainter.apk
"$ADB" shell input keyevent KEYCODE_WAKEUP
"$ADB" shell am start -n com.littlepainter.kids/.MainActivity
sleep 5
"$ADB" exec-out screencap -p > phone_home.png && echo "SHOT1_OK"
"$ADB" shell dumpsys window | grep -m1 mCurrentFocus
"$ADB" shell wm size; "$ADB" shell getprop ro.build.version.release; "$ADB" shell getprop ro.product.model
"$ADB" shell dumpsys package com.littlepainter.kids | grep -e versionName -e targetSdk | head -3
echo "== done $(date)"
} > test_phone.log 2>&1
