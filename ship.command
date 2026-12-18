#!/bin/bash
# Records any missing voice lines, builds the Android release and installs it on the phone.
# Log: ship.log
cd "$(dirname "$0")"
PY="$HOME/Library/Application Support/VoiceStudio/runtime/project/.venv/bin/python"
ADB="$HOME/Library/Android/sdk/platform-tools/adb"; [ -x "$ADB" ] || ADB=$(command -v adb)
export JAVA_HOME="$HOME/.jdks/jdk-21.0.11+10/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
unset HF_TOKEN HUGGING_FACE_HUB_TOKEN HUGGINGFACE_TOKEN
export HF_HUB_DISABLE_IMPLICIT_TOKEN=1 HF_HUB_DISABLE_TELEMETRY=1 PYTORCH_ENABLE_MPS_FALLBACK=1
GRADLE=$(ls -d "$HOME"/.gradle/wrapper/dists/gradle-8.11.1-all/*/gradle-8.11.1/bin/gradle 2>/dev/null | head -1)
{
echo "== voice $(date)"
caffeinate -i "$PY" tools/voice/generate.py 2>&1 | grep -viE "fetching|warning|it/s|^$" | tail -5
echo "== build"
( cd android && "$GRADLE" --no-daemon --offline bundleRelease assembleRelease </dev/null 2>&1 | tail -3 )
cp android/app/build/outputs/bundle/release/app-release.aab LittlePainter.aab && echo "AAB_OK"
cp android/app/build/outputs/apk/release/app-release.apk LittlePainter.apk && echo "APK_OK"
ls -lh LittlePainter.aab LittlePainter.apk
echo "== phone"
if "$ADB" get-state 2>/dev/null | grep -q device; then
  "$ADB" install -r LittlePainter.apk </dev/null
  "$ADB" shell am force-stop com.littlepainter.kids </dev/null
  "$ADB" shell am start -n com.littlepainter.kids/.MainActivity </dev/null; sleep 6
  "$ADB" exec-out screencap -p </dev/null > phone_01_start.png
  "$ADB" shell input tap 1016 580 </dev/null; sleep 3
  "$ADB" exec-out screencap -p </dev/null > phone_02_games.png
  echo "SHOTS_OK"
else echo "NO_DEVICE"; fi
echo "== ship done $(date) =="
} > ship.log 2>&1
