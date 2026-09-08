#!/usr/bin/env bash
# Cloudflare Workers 재배포 스크립트 (OpenAI Sites와 별개)
# 사용법: ./deploy-cf.sh   (사전에 `npx wrangler login` 필요)
set -e
cd "$(dirname "$0")"

echo "▶ 빌드..."
npm run build

echo "▶ D1 바인딩 주입 (빌드 시 placeholder로 초기화되므로 실제 DB로 교체)..."
node -e '
const fs = require("fs");
const p = "./dist/server/wrangler.json";
const c = JSON.parse(fs.readFileSync(p, "utf8"));
c.d1_databases = [{
  binding: "DB",
  database_name: "void-survivor-db",
  database_id: "944873d6-5899-4a0d-a84c-a66aa6b2c634",
}];
fs.writeFileSync(p, JSON.stringify(c));
console.log("  d1 =", JSON.stringify(c.d1_databases));
'

echo "▶ 배포..."
npx wrangler deploy --config dist/server/wrangler.json

echo "✅ 완료: https://sites-project.vtr1844.workers.dev"
