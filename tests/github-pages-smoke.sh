#!/bin/sh

set -eu

root_dir=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
workflow_file="$root_dir/.github/workflows/deploy-pages.yml"

check_contains() {
  if ! grep -Fq -- "$2" "$1"; then
    echo "Missing pattern '$2' in $1" >&2
    exit 1
  fi
}

if [ ! -f "$workflow_file" ]; then
  echo "Missing file: $workflow_file" >&2
  exit 1
fi

check_contains "$workflow_file" "name: Deploy GitHub Pages"
check_contains "$workflow_file" "push:"
check_contains "$workflow_file" "branches: [main]"
check_contains "$workflow_file" "actions/deploy-pages@v4"
check_contains "$workflow_file" "actions/upload-pages-artifact@v4"

echo "github pages workflow smoke check passed"
