#!/usr/bin/env bash
# Cloudflare Workers 재배포 스크립트 (OpenAI Sites와 별개)
# 사용법: bash deploy-cf.sh   (사전에 `npx wrangler login` 필요)
# 내 계정에 배포: npx wrangler d1 create void-survivor-db 로 만든 id를 넣어
#   D1_DATABASE_ID=<id> bash deploy-cf.sh
set -e
cd "$(dirname "$0")"

echo "▶ 빌드..."
npm run build

echo "▶ 워커 이름 + D1 바인딩 주입 (빌드 시 placeholder로 초기화되므로 실제 값으로 교체)..."
node -e '
const fs = require("fs");
const p = "./dist/server/wrangler.json";
const c = JSON.parse(fs.readFileSync(p, "utf8"));
c.name = "void-survivor";        // 배포 워커 이름 → URL 슬러그(void-survivor.<계정>.workers.dev)
c.topLevelName = "void-survivor";
c.d1_databases = [{
  binding: "DB",
  database_name: "void-survivor-db",
  database_id: process.env.D1_DATABASE_ID || "944873d6-5899-4a0d-a84c-a66aa6b2c634",
}];
fs.writeFileSync(p, JSON.stringify(c));
console.log("  name =", c.name, "· d1 =", JSON.stringify(c.d1_databases));
'

echo "▶ 원격 DB 스키마 적용(멱등)..."
bash "$(dirname "$0")/migrate-cf.sh"

echo "▶ 배포..."
npx wrangler deploy --config dist/server/wrangler.json

echo "✅ 완료: https://void-survivor.<계정 서브도메인>.workers.dev (원 저자 배포: https://void-survivor.vtr1844.workers.dev)"
