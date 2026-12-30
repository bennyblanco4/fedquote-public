#!/bin/bash
# Imports DIBBS issue dates into the site one at a time, through the
# site's own /api/opportunities sync (one DIBBS request per second).
#
#   SITE_URL=https://your-site scripts/backfill-dibbs.sh 09-24-2026 10-05-2026 ...
#
# Stops right away if DIBBS is down or showing its maintenance page.
set -u
cd "$(dirname "$0")/.."

page=$(curl -sL -m 30 "https://www.dibbs.bsm.dla.mil/RFQ/RfqDates.aspx?category=issue") || page=""
if [ -z "$page" ] || echo "$page" | grep -q "under maintenance"; then
  echo "DIBBS is down or under maintenance. Try again later."
  exit 1
fi

for date in "$@"; do
  echo "=== $date"
  node scripts/sync-dibbs.mjs "${SITE_URL:-http://127.0.0.1:3000}" "$date" 2>&1 | grep -v "^Page [0-9]* of" | tail -3
done
