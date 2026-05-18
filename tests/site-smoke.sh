#!/bin/sh

set -eu

root_dir=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)

check_file() {
  if [ ! -f "$1" ]; then
    echo "Missing file: $1" >&2
    exit 1
  fi
}

check_contains() {
  if ! grep -Fq -- "$2" "$1"; then
    echo "Missing pattern '$2' in $1" >&2
    exit 1
  fi
}

check_file "$root_dir/index.html"
check_file "$root_dir/styles.css"
check_file "$root_dir/script.js"
check_file "$root_dir/.github/workflows/deploy-pages.yml"

check_contains "$root_dir/index.html" "upcoming-events"
check_contains "$root_dir/index.html" "official-note"
check_contains "$root_dir/index.html" "dual-worlds"
check_contains "$root_dir/styles.css" "--color-bronze"
check_contains "$root_dir/script.js" "filterButtons"
check_contains "$root_dir/.github/workflows/deploy-pages.yml" "branches: [main]"
check_contains "$root_dir/.github/workflows/deploy-pages.yml" "actions/deploy-pages@v4"
check_contains "$root_dir/.github/workflows/deploy-pages.yml" "actions/upload-pages-artifact@v4"

echo "site smoke check passed"
