#!/bin/bash
# Builds the iOS app without signing, just to prove it compiles with the current web assets.
cd "$(dirname "$0")"
{
echo "== unsigned archive $(date)"
rm -rf ios/build/Check.xcarchive
xcodebuild -project ios/LittlePainter.xcodeproj -scheme LittlePainter -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$PWD/ios/build/Check.xcarchive" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
  archive 2>&1 | grep -E "error|\*\*|ARCHIVE" | head -30
echo "EXIT=${PIPESTATUS[0]}"
du -sh ios/build/Check.xcarchive 2>&1
/usr/libexec/PlistBuddy -c "Print :ApplicationProperties:CFBundleShortVersionString" ios/build/Check.xcarchive/Info.plist 2>&1
/usr/libexec/PlistBuddy -c "Print :ApplicationProperties:CFBundleVersion" ios/build/Check.xcarchive/Info.plist 2>&1
echo "== done $(date) =="
} > ios_check.log 2>&1
