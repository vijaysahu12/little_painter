#!/bin/bash
# Opens Painting > India on the phone and takes a few screenshots.
cd "$(dirname "$0")"
ADB="$HOME/Library/Android/sdk/platform-tools/adb"; [ -x "$ADB" ] || ADB=$(command -v adb)
{
"$ADB" shell am force-stop com.littlepainter.kids </dev/null
"$ADB" shell am start -n com.littlepainter.kids/.MainActivity </dev/null; sleep 6
"$ADB" shell input tap 370 580 </dev/null; sleep 3          # Painting
"$ADB" exec-out screencap -p </dev/null > ph_paint.png
"$ADB" shell input swipe 160 1600 160 500 400 </dev/null; sleep 2   # scroll the category rail
"$ADB" exec-out screencap -p </dev/null > ph_cats.png
echo done
} > india_shot.log 2>&1
