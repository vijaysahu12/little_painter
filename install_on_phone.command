#!/bin/bash
# Double-click this file on the Mac to install Little Painter on the connected Android phone.
cd "$(dirname "$0")"
ADB=$(command -v adb || true)
for p in "$HOME/Library/Android/sdk/platform-tools/adb" /opt/homebrew/bin/adb /usr/local/bin/adb; do
  [ -z "$ADB" ] && [ -x "$p" ] && ADB="$p"
done
if [ -z "$ADB" ]; then
  echo "adb nahi mila. Pehle yeh chalaiye:  brew install android-platform-tools"
  read -n 1 -s -r -p "Band karne ke liye koi key dabaiye..."; exit 1
fi
echo "Connected phones:"; "$ADB" devices
"$ADB" install -r LittlePainter.apk && echo "Install ho gaya. Phone mein 'Little Painter' kholiye."
read -n 1 -s -r -p "Band karne ke liye koi key dabaiye..."
