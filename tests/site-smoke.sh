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
check_file "$root_dir/.nojekyll"
check_file "$root_dir/assets/fonts/harmonyos-sans-sc-medium.woff2"
check_file "$root_dir/assets/fonts/LICENSE-HarmonyOS-Sans.txt"

check_contains "$root_dir/index.html" "Connecting Vintage Culture"
check_contains "$root_dir/index.html" "cross-border platform"
check_contains "$root_dir/index.html" "business-lines"
check_contains "$root_dir/index.html" "vintage-events"
check_contains "$root_dir/index.html" "resale-network"
check_contains "$root_dir/index.html" "authentication-technology"
check_contains "$root_dir/index.html" "partnership-form"
check_contains "$root_dir/index.html" "reference-marquee"
check_contains "$root_dir/index.html" "collection-hero"
check_contains "$root_dir/index.html" "catalog-filter-row"
check_contains "$root_dir/index.html" "collection-card"
check_contains "$root_dir/index.html" "second-hand luxury Asia"
check_contains "$root_dir/index.html" "探索业务"
check_contains "$root_dir/index.html" "合作联系"
check_contains "$root_dir/index.html" "业务板块"
check_contains "$root_dir/index.html" "区域网络"
check_contains "$root_dir/index.html" "鉴定科技"
check_contains "$root_dir/index.html" "发送合作咨询"
check_contains "$root_dir/script.js" "zhLabel"
check_contains "$root_dir/styles.css" "--color-burgundy"
check_contains "$root_dir/styles.css" ".reference-marquee"
check_contains "$root_dir/styles.css" ".collection-hero"
check_contains "$root_dir/styles.css" ".catalog-filter-row"
check_contains "$root_dir/styles.css" ".language-toggle"
check_contains "$root_dir/styles.css" '@font-face'
check_contains "$root_dir/styles.css" 'font-family: "HarmonyOS Sans SC"'
check_contains "$root_dir/styles.css" '--font-display: "Avenir Next Condensed"'
check_contains "$root_dir/styles.css" '--font-body: "Avenir Next", "HarmonyOS Sans SC"'
check_contains "$root_dir/script.js" "languageButtons"
check_contains "$root_dir/script.js" "partnershipForm"

echo "site smoke check passed"
