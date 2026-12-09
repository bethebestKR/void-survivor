#!/usr/bin/env bash
# 옛 워커(sites-project.vtr1844.workers.dev)를 "서버 이전 안내" 페이지로 교체 배포한다.
# 게임 본체는 void-survivor 워커로 이전. 사전: `npx wrangler login`.
#
# 주의: repo 루트에는 메인 배포가 남긴 .wrangler/deploy/config.json 이 있어서,
# redirect-worker 안에서 그냥 `wrangler deploy`를 하면 로컬 wrangler.toml 과 충돌한다.
# 그래서 repo 밖 임시 디렉터리로 파일을 복사해 그곳에서 배포한다(설정 탐색 격리).
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
WRANGLER="$ROOT/node_modules/.bin/wrangler"
SRC="$ROOT/redirect-worker"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cp "$SRC/worker.js" "$SRC/wrangler.toml" "$TMP/"
echo "▶ 옛 워커(sites-project)를 이전 안내 페이지로 배포... (격리 디렉터리: $TMP)"
( cd "$TMP" && "$WRANGLER" deploy )
echo "✅ 완료: https://sites-project.vtr1844.workers.dev 에서 이전 안내 + 새 주소 링크가 표시됩니다."
