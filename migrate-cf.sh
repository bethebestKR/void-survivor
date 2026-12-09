#!/usr/bin/env bash
# 원격 D1(void-survivor-db)에 시즌3 스키마를 멱등적으로 적용한다.
# 사전: `npx wrangler login`. deploy-cf.sh가 배포 전에 자동 호출하지만, 단독 실행도 안전하다.
set -e
cd "$(dirname "$0")"
DBNAME="void-survivor-db"
run() { npx wrangler d1 execute "$DBNAME" --remote --yes --command "$1"; }

echo "▶ picks 테이블(테크트리 로깅)..."
run "CREATE TABLE IF NOT EXISTS picks (id INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT NOT NULL, pick_id TEXT NOT NULL, pick_kind TEXT NOT NULL, rarity INTEGER NOT NULL DEFAULT 0, level INTEGER NOT NULL DEFAULT 1, game_time REAL NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);"
run "CREATE INDEX IF NOT EXISTS picks_pick_idx ON picks (pick_id, rarity);"

echo "▶ settings 테이블(황제 명언 등)..."
run "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL);"

echo "▶ scores.season 컬럼(이미 있으면 건너뜀)..."
npx wrangler d1 execute "$DBNAME" --remote --yes --command \
  "ALTER TABLE scores ADD COLUMN season INTEGER NOT NULL DEFAULT 2;" \
  || echo "  (season 컬럼이 이미 존재 — 건너뜀)"
run "CREATE INDEX IF NOT EXISTS scores_season_idx ON scores (season, seconds desc, created_at asc);"

echo "▶ scores.difficulty 컬럼(난이도별 랭킹 분리, 이미 있으면 건너뜀)..."
npx wrangler d1 execute "$DBNAME" --remote --yes --command \
  "ALTER TABLE scores ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'normal';" \
  || echo "  (difficulty 컬럼이 이미 존재 — 건너뜀)"
run "CREATE INDEX IF NOT EXISTS scores_mode_idx ON scores (season, difficulty, seconds desc, created_at asc);"

echo "✅ 원격 DB 스키마 적용 완료 (기존 scores 기록은 season=2 · difficulty='normal'로 보존)"
