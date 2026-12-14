#!/bin/bash
# Build Rainbow Champs for the connected iPhone, install it and launch it.
cd "$(dirname "$0")"
K=.appstore/AuthKey_G5UJDCJDY9.p8
AUTH=(-allowProvisioningUpdates -allowProvisioningDeviceRegistration -authenticationKeyPath "$PWD/$K" -authenticationKeyID G5UJDCJDY9 -authenticationKeyIssuerID 6b349ab1-c0cc-4c9e-ae9a-cefbee87bc98)
{
echo "== devices $(date)"
xcrun devicectl list devices 2>&1
UDID=$(xcrun devicectl list devices 2>/dev/null | grep -iE "iphone|ipad" | grep -viE "unavailable|simulator" | head -1 | awk '{for(i=1;i<=NF;i++) if($i ~ /^[0-9A-F]{8}-[0-9A-F]{4}-/) print $i}')
HW=$(xcrun xctrace list devices 2>/dev/null | sed -n '/== Devices ==/,/== Simulators ==/p' | grep -iE "iphone|ipad" | head -1 | sed -E 's/.*\(([0-9A-Fa-f-]{20,})\)$/\1/')
echo "COREDEVICE_ID=$UDID"; echo "HW_UDID=$HW"
xcrun xctrace list devices 2>&1 | sed -n '/== Devices ==/,/== Simulators ==/p'
if [ -n "$HW" ]; then
  echo "== build"
  xcodebuild -project ios/LittlePainter.xcodeproj -scheme LittlePainter -configuration Debug -destination "id=$HW" \
     -derivedDataPath "$PWD/ios/build/dev" "${AUTH[@]}" build 2>&1 | grep -E "error|Signing|Provisioning|BUILD|\*\*|registered|Device" | head -40
  APP=$(ls -d ios/build/dev/Build/Products/Debug-iphoneos/LittlePainter.app 2>/dev/null)
  echo "APP=$APP"
  if [ -n "$APP" ]; then
    echo "== install"; xcrun devicectl device install app --device "$HW" "$APP" 2>&1 | tail -8
    echo "== launch"; xcrun devicectl device process launch --device "$HW" com.littlepainter.kids 2>&1 | tail -5
  fi
fi
echo "== ios device done =="
} > ios_device.log 2>&1
