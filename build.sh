#!/bin/bash
# Builds Tunnelvision.app (needs Xcode command line tools, macOS 14+)
set -e
cd "$(dirname "$0")"
swift build -c release --arch arm64 --arch x86_64   # universal: Apple Silicon + Intel
APP=Tunnelvision.app
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
BIN="$(swift build -c release --arch arm64 --arch x86_64 --show-bin-path)/Tunnelvision"
if [ ! -f "$BIN" ]; then
  BIN="$(find .build -type f -name Tunnelvision -perm -u+x | head -1)"
fi
[ -f "$BIN" ] || { echo "Could not find the built Tunnelvision binary"; exit 1; }
cp "$BIN" "$APP/Contents/MacOS/Tunnelvision"
iconutil -c icns Resources/AppIcon.iconset -o "$APP/Contents/Resources/AppIcon.icns"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Tunnelvision</string>
  <key>CFBundleDisplayName</key><string>Tunnelvision</string>
  <key>CFBundleIdentifier</key><string>com.example.tunnelvision</string>
  <key>CFBundleExecutable</key><string>Tunnelvision</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>LSUIElement</key><true/>
</dict></plist>
PLIST
codesign --force --sign - "$APP"
echo "Built $APP — run: open $APP"
