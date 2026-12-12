#!/bin/bash
cd "$(dirname "$0")"
DEV="iPhone 17"
{
echo "== build $(date) =="
xcodebuild -project ios/LittlePainter.xcodeproj -target LittlePainter -configuration Debug -sdk iphonesimulator \
  SYMROOT="$PWD/ios/build" OBJROOT="$PWD/ios/build/obj" CODE_SIGNING_ALLOWED=NO build 2>&1 | grep -E "error|warning: |BUILD|\*\*" | head -60
APP="ios/build/Debug-iphonesimulator/LittlePainter.app"
ls -d "$APP" && ls "$APP" | head -20
echo "== simulator =="
xcrun simctl boot "$DEV" 2>&1
xcrun simctl bootstatus "$DEV" -b 2>&1 | tail -2
xcrun simctl install "$DEV" "$APP" 2>&1
xcrun simctl launch "$DEV" com.littlepainter.kids 2>&1
sleep 10
xcrun simctl io "$DEV" screenshot phone_ios_home.png 2>&1
echo "== done =="
} > build_ios.log 2>&1
