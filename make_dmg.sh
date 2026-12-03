#!/bin/bash
# Builds a simple Tunnelvision.dmg (free distribution: ad-hoc signed, not notarized).
set -e
cd "$(dirname "$0")"

./build.sh

rm -rf dmg Tunnelvision.dmg
mkdir dmg
cp -R Tunnelvision.app dmg/
ln -s /Applications dmg/Applications

hdiutil create -volname "Tunnelvision" -srcfolder dmg -ov -format UDZO Tunnelvision.dmg

rm -rf dmg
echo "Done: Tunnelvision.dmg"
