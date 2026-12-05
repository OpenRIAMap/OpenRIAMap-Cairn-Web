#!/usr/bin/env bash
set -euo pipefail
shard=$1
export CAIRNMAP_APP_URL=http://127.0.0.1:5298
export CAIRNMAP_CDP_PORT=9502
export CAIRNMAP_ACCEPTANCE_OUT="$GITHUB_WORKSPACE/.ci-results/browser/$shard/verification"
mkdir -p "$CAIRNMAP_ACCEPTANCE_OUT"
python3 -m venv "$RUNNER_TEMP/ci-browser-venv"
"$RUNNER_TEMP/ci-browser-venv/bin/pip" install websocket-client==1.8.0 Pillow==11.1.0
export PATH="$RUNNER_TEMP/ci-browser-venv/bin:$PATH"
npm run dev -- --host 127.0.0.1 --port 5298 --strictPort > ".ci-results/vite-$shard.log" 2>&1 &
vite_pid=$!
browser_pid=''
trap 'kill "$vite_pid" ${browser_pid:-} 2>/dev/null || true' EXIT
if [[ "$shard" == firefox ]]; then
  export CAIRNMAP_BROWSER_PROTOCOL=bidi
  export CAIRNMAP_BROWSER_PORT=9503
  mkdir -p "$RUNNER_TEMP/firefox-ci-profile"
  firefox --headless --no-remote --profile "$RUNNER_TEMP/firefox-ci-profile" --remote-debugging-port 9503 about:blank > .ci-results/firefox.log 2>&1 &
  browser_pid=$!
  endpoint=http://127.0.0.1:9503/
else
  chrome=$(command -v google-chrome || command -v chromium || command -v chromium-browser)
  "$chrome" --headless=new --no-sandbox --disable-dev-shm-usage --disable-background-networking --disable-component-update --no-first-run --no-default-browser-check \
    --remote-debugging-port=9502 --remote-allow-origins=http://127.0.0.1:9502 \
    --host-resolver-rules='MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1' \
    --user-data-dir="$RUNNER_TEMP/chromium-ci-profile" about:blank > .ci-results/chromium.log 2>&1 &
  browser_pid=$!
  endpoint=http://127.0.0.1:9502/json/version
fi
ready=false
for attempt in $(seq 1 60); do
  if curl --noproxy '*' -fsS "$CAIRNMAP_APP_URL/" >/dev/null 2>&1 && curl --noproxy '*' -s "$endpoint" >/dev/null 2>&1; then ready=true; break; fi
  sleep 0.5
done
if [[ "$ready" != true ]]; then echo 'Browser/service did not start'; exit 1; fi
node scripts/ci/ci.mjs run "$shard"
