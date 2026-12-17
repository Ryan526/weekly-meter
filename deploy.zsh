#!/bin/zsh
set -eu
cd "${0:A:h}"
base="$HOME/Library/Application Support/WeeklyMeter"
plist="$HOME/Library/LaunchAgents/local.weeklymeter.plist"
if [[ -e "$base" || -L "$base" || -e "$plist" || -L "$plist" ]]; then
    echo "Existing meter files detected. Quit and review the previous installation first." >&2
    exit 1
fi
mkdir -p "$base" "$HOME/Library/LaunchAgents"
cp Meter.command meter.js usage.cjs hotkey.js shortcut.txt "$base/"
osacompile -o "$base/Weekly Meter.app" launcher.applescript
cat > "$plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>Label</key><string>local.weeklymeter</string>
<key>ProgramArguments</key><array><string>/bin/zsh</string><string>Meter.command</string></array>
<key>WorkingDirectory</key><string></string>
<key>RunAtLoad</key><true/>
<key>LimitLoadToSessionType</key><string>Aqua</string>
<key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
</dict></plist>
PLIST
plutil -replace WorkingDirectory -string "$base" "$plist"
plutil -lint "$plist"
launchctl bootstrap "gui/$(id -u)" "$plist"
