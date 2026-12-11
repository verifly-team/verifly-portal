#!/bin/sh

set -eu

root_dir=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
dist_dir="$root_dir/dist"

rm -rf "$dist_dir"
mkdir -p "$dist_dir/assets"

cp "$root_dir/index.html" "$dist_dir/index.html"
cp "$root_dir/styles.css" "$dist_dir/styles.css"
cp "$root_dir/script.js" "$dist_dir/script.js"
cp "$root_dir/.nojekyll" "$dist_dir/.nojekyll"
cp -R "$root_dir/assets/." "$dist_dir/assets/"

revision="${GITHUB_SHA:-}"
if [ -z "$revision" ]; then
  revision=$(git -C "$root_dir" rev-parse HEAD 2>/dev/null || printf 'local')
fi

printf '%s\n' "$revision" > "$dist_dir/REVISION"
echo "built dist ($revision)"
