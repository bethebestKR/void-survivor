#!/usr/bin/env bash
# 로컬 개발용 D1(SQLite)에 테이블을 만든다. clone 후 한 번만 실행하면 된다.
# vite.config.ts가 쓰는 로컬 DB(placeholder id)와 같은 파일(.wrangler/state)에 적용된다.
set -e
cd "$(dirname "$0")/.."
CONFIG=scripts/local-d1.json
run() { npx wrangler d1 execute DB --local --config "$CONFIG" --persist-to .wrangler/state "$@"; }

if run --json --command "SELECT name FROM sqlite_master WHERE type='table' AND name='scores'" 2>/dev/null | grep -q '"scores"'; then
  echo "✅ 로컬 DB가 이미 준비되어 있습니다. (초기화하려면 .wrangler/state 폴더를 지우고 다시 실행)"
  exit 0
fi

for f in drizzle/0*.sql; do
  echo "▶ $f"
  run --file "$f" >/dev/null
done
echo "✅ 로컬 DB 준비 완료 — npm run dev 로 실행하세요."
