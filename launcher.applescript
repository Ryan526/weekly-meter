do shell script "set -e
cd \"$HOME/Library/Application Support/WeeklyMeter\"
service=gui/$(/usr/bin/id -u)/local.weeklymeter
if /bin/launchctl print \"$service\" | /usr/bin/grep -q '^[[:space:]]*pid = '; then
    /usr/bin/touch .toggle
else
    /bin/launchctl kickstart \"$service\"
fi"
