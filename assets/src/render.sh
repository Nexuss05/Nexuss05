#!/usr/bin/env bash
# Renders the profile images from the HTML sources in this folder with headless Chrome (macOS fonts: Avenir Next).
# Same look as the README images of the skills: near-black, violet, near-white, 4 px Bayer-dithered pixel art.
#   assets/src/render.sh            all images
#   assets/src/render.sh header     one image
# SCALE=2 (default) renders at 2x for sharp pixels on Retina screens; LANGS="en it" also writes name.it.png.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
SCALE="${SCALE:-2}"
# name  width  height  output  [query]
IMAGES="header 1280 620 header.png
skills 1600 300 skills.png
skill 800 520 skill-company-brain.png id=company-brain
skill 800 520 skill-aura-design.png id=aura-design
skill 800 520 skill-legal-platform.png id=legal-platform
skill 800 520 skill-app-store-release.png id=app-store-release
site 1600 560 website.png
appstore 1600 640 app-store.png
article 1600 560 article-settings-bundle.png
footer 1600 300 footer.png
avatar 460 460 avatar.png"
echo "$IMAGES" | while read -r name w h out query; do
  [ $# -gt 0 ] && [ "$1" != "$name" ] && [ "$1" != "${out%.png}" ] && continue
  for lang in ${LANGS:-en}; do
    file="$out"; [ "$lang" = en ] || file="${out%.png}.$lang.png"
    tmp="$(mktemp -d)"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor="$SCALE" \
      --run-all-compositor-stages-before-draw --allow-file-access-from-files --virtual-time-budget=4000 \
      --user-data-dir="$tmp" --window-size="$w,$h" --screenshot="$PWD/../$file" \
      "file://$PWD/$name.html?lang=$lang&${query:-}" >/dev/null 2>&1
    rm -rf "$tmp"
    echo "assets/$file"
  done
done
