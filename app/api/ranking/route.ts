import { env } from 'cloudflare:workers';

export const dynamic = 'force-dynamic';

type Env = { DB?: D1Database };
type ScoreRow = {
  id: number;
  name: string;
  seconds: number;
  kills: number;
  level: number;
  created_at: number;
};

const LIMIT = 20;

function db(): D1Database {
  const binding = (env as Env).DB;
  if (!binding) throw new Error('랭킹 저장소(D1)가 연결되지 않았습니다.');
  return binding;
}

async function topScores(d: D1Database): Promise<ScoreRow[]> {
  const { results } = await d
    .prepare(
      `SELECT id, name, seconds, kills, level, created_at
       FROM scores ORDER BY seconds DESC, created_at ASC LIMIT ?`,
    )
    .bind(LIMIT)
    .all<ScoreRow>();
  return results ?? [];
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

export async function GET() {
  try {
    const d = db();
    return json({ scores: await topScores(d) });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const d = db();
    const body = (await request.json().catch(() => null)) as {
      name?: unknown;
      seconds?: unknown;
      kills?: unknown;
      level?: unknown;
    } | null;
    if (!body) return json({ error: '잘못된 요청입니다.' }, 400);

    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const name = (rawName || '익명 생존자').slice(0, 16);
    const seconds = Number(body.seconds);
    const kills = Math.max(0, Math.floor(Number(body.kills) || 0));
    const level = Math.max(1, Math.floor(Number(body.level) || 1));
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 86400)
      return json({ error: '유효하지 않은 기록입니다.' }, 400);

    await d
      .prepare(
        `INSERT INTO scores (name, seconds, kills, level, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(name, seconds, kills, level, Date.now())
      .run();

    const scores = await topScores(d);
    const rank =
      scores.findIndex(
        (s) => s.name === name && Math.abs(s.seconds - seconds) < 0.001,
      ) + 1;
    return json({ scores, rank: rank || null });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
}
