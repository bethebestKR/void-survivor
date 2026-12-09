import { env } from 'cloudflare:workers';

export const dynamic = 'force-dynamic';

type Env = { DB?: D1Database };

// 한 판에서 여러 선택이 쌓이므로 배치로 받아 한 번에 적재한다(발사 후 망각).
type PickInput = {
  pickId?: unknown;
  pickKind?: unknown;
  rarity?: unknown;
  level?: unknown;
  gameTime?: unknown;
};

const MAX_BATCH = 200;

function db(): D1Database {
  const binding = (env as Env).DB;
  if (!binding) throw new Error('선택 로그 저장소(D1)가 연결되지 않았습니다.');
  return binding;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

export async function POST(request: Request) {
  try {
    const d = db();
    const body = (await request.json().catch(() => null)) as {
      runId?: unknown;
      picks?: unknown;
    } | null;
    if (!body) return json({ error: '잘못된 요청입니다.' }, 400);

    const runId = (typeof body.runId === 'string' ? body.runId.trim() : '').slice(
      0,
      40,
    );
    if (!runId) return json({ error: '유효하지 않은 run_id 입니다.' }, 400);

    const raw = Array.isArray(body.picks) ? (body.picks as PickInput[]) : [];
    if (!raw.length) return json({ error: '선택 데이터가 없습니다.' }, 400);
    if (raw.length > MAX_BATCH)
      return json({ error: '한 번에 보낼 수 있는 선택 수를 초과했습니다.' }, 400);

    const now = Date.now();
    const stmt = d.prepare(
      `INSERT INTO picks (run_id, pick_id, pick_kind, rarity, level, game_time, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const rows: D1PreparedStatement[] = [];
    for (const p of raw) {
      const pickId = (typeof p.pickId === 'string' ? p.pickId.trim() : '').slice(
        0,
        24,
      );
      if (!pickId) continue; // id 없는 항목은 조용히 건너뛴다.
      const pickKind = p.pickKind === 'weapon' ? 'weapon' : 'stat';
      const rarity = Math.min(3, Math.max(0, Math.floor(Number(p.rarity) || 0)));
      const level = Math.max(1, Math.floor(Number(p.level) || 1));
      const gt = Number(p.gameTime);
      const gameTime = Number.isFinite(gt) ? Math.min(86400, Math.max(0, gt)) : 0;
      rows.push(stmt.bind(runId, pickId, pickKind, rarity, level, gameTime, now));
    }
    if (!rows.length) return json({ error: '유효한 선택이 없습니다.' }, 400);

    await d.batch(rows);
    return json({ ok: true, inserted: rows.length });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
}
