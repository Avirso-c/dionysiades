#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
unset SUPABASE_URL SUPABASE_PUBLISHABLE_KEY
python3 audits/rebuild.py ..
python3 test-integration/assembler.py
node --test ./*.test.mjs | tee audits/unitaires.txt
node test-integration/pwa_test.mjs | tee audits/integration.txt
test "$(grep -c '^ok ' audits/integration.txt)" -ge 54
node db/test_schema.mjs | tee audits/sql.txt
NACRE_HTML=../index.html python3 -u audits/stack.py | tee audits/stack.txt
python3 build.py
python3 -m http.server 8765 --bind 127.0.0.1 --directory pwa >/dev/null 2>&1 &
serveur=$!
trap 'kill "$serveur" 2>/dev/null || true' EXIT
sleep 1
kill -0 "$serveur"
python3 audits/mobile.py | tee audits/mobile.txt
python3 audits/accessibilite.py | tee audits/accessibilite.txt
python3 audits/guide.py | tee audits/guide.txt
python3 audits/lecture.py | tee audits/lecture.txt
python3 audits/rebuild.py ..
(cd .. && sha256sum index.html sw.js manifest.webmanifest icon-*.png) > audits/cloud.sha256
