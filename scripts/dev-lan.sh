#!/usr/bin/env bash
# Starts the Next.js dev server on all network interfaces so phones and other
# computers on the same Wi-Fi / LAN can open the site.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

node -e "
const os = require('os');
const list = [];
for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
  for (const a of addrs) {
    if (a.family === 'IPv4' && !a.internal) list.push(name + '  http://' + a.address + ':3000');
  }
}
console.log('');
console.log('Site on this computer:  http://localhost:3000');
if (list.length) {
  console.log('Site on the local network:');
  for (const l of list) console.log('  ' + l);
} else {
  console.log('No LAN IPv4 address found. Check your Wi-Fi / Ethernet connection.');
}
console.log('');
console.log('Stop the server with Ctrl+C.');
"

node node_modules/next/dist/bin/next dev --hostname 0.0.0.0 --port 3000
