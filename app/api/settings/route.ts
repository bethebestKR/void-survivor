import { env } from 'cloudflare:workers';

export const dynamic = 'force-dynamic';

type Env = { DB?: D1Database; ADMIN_TOKEN?: string };
type SettingRow = { key: string; value: string };

// 배포 없이 바꿀 수 있는 문구들의 기본값. DB에 값이 있으면 그것으로 덮어쓴다.
const DEFAULTS: Record<string, string> = {
  emperor_name: 'hoho',
  emperor_title: '시즌 2의 황제',
  emperor_quote: '태양은 하나다.\n그게 바로 나, hoho다.',
};
// 수정 가능한 키만 허용(임의 키 주입 방지).
const ALLOWED = new Set(Object.keys(DEFAULTS));

function db(): D1Database {
  const binding = (env as Env).DB;
  if (!binding) throw new Error('설정 저장소(D1)가 연결되지 않았습니다.');
  return binding;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

async function readAll(d: D1Database): Promise<Record<string, string>> {
  const { results } = await d
    .prepare(`SELECT key, value FROM settings`)
    .all<SettingRow>();
  const merged: Record<string, string> = { ...DEFAULTS };
  for (const r of results ?? []) merged[r.key] = r.value;
  return merged;
}

export async function GET() {
  try {
    const d = db();
    const s = await readAll(d);
    return json({
      settings: s,
      emperor: {
        name: s.emperor_name,
        title: s.emperor_title,
        quote: s.emperor_quote,
      },
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const admin = (env as Env).ADMIN_TOKEN;
    if (!admin)
      return json({ error: '수정 기능이 비활성화되어 있습니다(ADMIN_TOKEN 미설정).' }, 403);
    const token =
      request.headers.get('x-admin-token') ||
      new URL(request.url).searchParams.get('token') ||
      '';
    if (token !== admin) return json({ error: '권한이 없습니다.' }, 401);

    const body = (await request.json().catch(() => null)) as {
      updates?: Record<string, unknown>;
      key?: unknown;
      value?: unknown;
    } | null;
    if (!body) return json({ error: '잘못된 요청입니다.' }, 400);

    // { updates: {key: value} } 또는 { key, value } 둘 다 허용.
    const updates: Record<string, unknown> =
      body.updates && typeof body.updates === 'object'
        ? body.updates
        : typeof body.key === 'string'
          ? { [body.key]: body.value }
          : {};

    const now = Date.now();
    const rows: D1PreparedStatement[] = [];
    const applied: string[] = [];
    const database = db();
    const upsert = database.prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    );
    for (const [k, v] of Object.entries(updates)) {
      if (!ALLOWED.has(k)) continue; // 허용된 키만 반영
      if (typeof v !== 'string') continue;
      rows.push(upsert.bind(k, v.slice(0, 400), now));
      applied.push(k);
    }
    if (!rows.length) return json({ error: '반영할 유효한 설정이 없습니다.' }, 400);

    await database.batch(rows);
    return json({ ok: true, updated: applied });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
}
