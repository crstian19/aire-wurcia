#!/usr/bin/env bash
# Cabinet Grotesk, ITF Free Font License 2.0: self-hosting is allowed, redistributing the file is not.
# That is why it is gitignored. Do not subset or convert it either.
set -euo pipefail
sum=f71103771c9e32406026b6ea46c7e57cb977d5884e70d0f1beeab91ab2c7abb6
out="$(dirname "$0")/../src/assets/fonts/CabinetGrotesk-Variable.woff2"
check() { echo "$sum  $1" | sha256sum --check --status; }
if [ -f "$out" ] && check "$out"; then exit 0; fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL --retry 3 https://api.fontshare.com/v2/fonts/download/cabinet-grotesk -o "$tmp/font.zip"
unzip -qj "$tmp/font.zip" '*/WEB/fonts/CabinetGrotesk-Variable.woff2' -d "$tmp"
check "$tmp/CabinetGrotesk-Variable.woff2" || { echo 'Cabinet Grotesk changed upstream: review it and update the checksum' >&2; exit 1; }
mkdir -p "$(dirname "$out")"
mv "$tmp/CabinetGrotesk-Variable.woff2" "$out"
