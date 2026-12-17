#!/bin/zsh
set -eu
cd "${0:A:h}"
resources=/Applications/ChatGPT.app/Contents/Resources
export METER_CODEX="$resources/codex-cli/CodexCLI.app/Contents/MacOS/codex"
runner="$resources/node"
[[ -x "$METER_CODEX" ]] || export METER_CODEX="$(command -v codex)"
[[ -x "$runner" ]] || runner="$(command -v node)"
if [[ ${1:-} == --example ]]; then
    /usr/bin/osascript -l JavaScript meter.js "$runner" "$PWD/usage.cjs" M --example
    # Keep only PNG image chunks. AppKit may embed a monitor-specific profile.
    "$runner" <<'NODE'
const fs = require('node:fs')
const file = 'docs/example.png'
const png = fs.readFileSync(file)
const chunks = [png.subarray(0, 8)]
for (let i = 8; i < png.length;) {
  const end = i + 12 + png.readUInt32BE(i)
  if (['IHDR', 'IDAT', 'IEND'].includes(png.toString('ascii', i+4, i+8)))
    chunks.push(png.subarray(i, end))
  i = end
}
fs.writeFileSync(file, Buffer.concat(chunks))
NODE
    exit 0
fi
exec /usr/bin/osascript -l JavaScript meter.js "$runner" "$PWD/usage.cjs" "$(cat shortcut.txt)" "$@"
