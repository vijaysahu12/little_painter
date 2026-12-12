#!/bin/bash
# Builds the Play Store bundle (LittlePainter.aab) and a matching APK, installs the APK on the
# connected phone, opens it and saves a phone screenshot. Everything is logged to build_play.log.
cd "$(dirname "$0")"
export JAVA_HOME="$HOME/.jdks/jdk-21.0.11+10/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
GRADLE=$(ls -d "$HOME"/.gradle/wrapper/dists/gradle-8.11.1-all/*/gradle-8.11.1/bin/gradle 2>/dev/null | head -1)
ADB="$ANDROID_HOME/platform-tools/adb"; [ -x "$ADB" ] || ADB=$(command -v adb)
{
echo "== start $(date)"; echo "gradle=$GRADLE"
cd android
"$GRADLE" --no-daemon --offline bundleRelease assembleRelease || { echo "== offline build failed, retrying online"; "$GRADLE" --no-daemon bundleRelease assembleRelease; }
echo "GRADLE_EXIT=$?"
cd ..
cp android/app/build/outputs/bundle/release/app-release.aab LittlePainter.aab && echo "AAB_OK"
cp android/app/build/outputs/apk/release/app-release.apk LittlePainter.apk && echo "APK_OK"
echo "== phone"; "$ADB" devices
"$ADB" install -r LittlePainter.apk
"$ADB" shell am start -n com.littlepainter.kids/.MainActivity
sleep 5
"$ADB" exec-out screencap -p > phone_home.png && echo "SHOT_OK"
"$ADB" shell wm size; "$ADB" shell getprop ro.build.version.release; "$ADB" shell getprop ro.product.model
echo "== done $(date)"
} > build_play.log 2>&1
