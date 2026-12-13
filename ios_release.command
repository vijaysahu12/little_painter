#!/bin/bash
# Archive the iOS app and (with "upload" as $1 or when .appstore/UPLOAD exists) send it to App Store Connect.
cd "$(dirname "$0")"
K=.appstore/AuthKey_G5UJDCJDY9.p8
AUTH=(-allowProvisioningUpdates -authenticationKeyPath "$PWD/$K" -authenticationKeyID G5UJDCJDY9 -authenticationKeyIssuerID 6b349ab1-c0cc-4c9e-ae9a-cefbee87bc98)
A="$PWD/ios/build/RainbowChamps.xcarchive"
{
echo "== archive $(date)"
rm -rf "$A"
xcodebuild -project ios/LittlePainter.xcodeproj -scheme LittlePainter -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$A" "${AUTH[@]}" archive 2>&1 | grep -E "error|warning: |Signing|Provisioning|ARCHIVE|\*\*" | head -60
echo "ARCHIVE_EXIT=${PIPESTATUS[0]}"
ls -d "$A" 2>&1
if [ -f .appstore/UPLOAD ]; then
  echo "== upload $(date)"
  xcodebuild -exportArchive -archivePath "$A" -exportOptionsPlist ios/ExportOptions.plist -exportPath "$PWD/ios/build/export" "${AUTH[@]}" 2>&1 | grep -vE "^\s*$" | tail -40
  echo "UPLOAD_EXIT=${PIPESTATUS[0]}"
fi
echo "== ios release done =="
} > ios_release.log 2>&1
