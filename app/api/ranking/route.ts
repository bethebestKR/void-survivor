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
// 현재 시즌. 시즌을 넘길 때 이 값만 올리면 이전 시즌 기록은 DB에 보존된 채 리더보드가 초기화된다.
const CURRENT_SEASON = 4;

function db(): D1Database {
  const binding = (env as Env).DB;
  if (!binding) throw new Error('랭킹 저장소(D1)가 연결되지 않았습니다.');
  return binding;
}

// 난이도(difficulty)를 주면 해당 난이도만, 없으면 시즌 전체(지난 시즌 아카이브용)를 반환한다.
async function topScores(
  d: D1Database,
  season = CURRENT_SEASON,
  difficulty?: string,
): Promise<ScoreRow[]> {
  if (difficulty) {
    const { results } = await d
      .prepare(
        `SELECT id, name, seconds, kills, level, created_at
         FROM scores WHERE season = ? AND difficulty = ?
         ORDER BY seconds DESC, created_at ASC LIMIT ?`,
      )
      .bind(season, difficulty, LIMIT)
      .all<ScoreRow>();
    return results ?? [];
  }
  const { results } = await d
    .prepare(
      `SELECT id, name, seconds, kills, level, created_at
       FROM scores WHERE season = ? ORDER BY seconds DESC, created_at ASC LIMIT ?`,
    )
    .bind(season, LIMIT)
    .all<ScoreRow>();
  return results ?? [];
}

// 유효 난이도만 통과시킨다(그 외 값은 무시).
function normalizeDifficulty(v: unknown): 'easy' | 'hard' | undefined {
  return v === 'easy' || v === 'hard' ? v : undefined;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

export async function GET(request: Request) {
  try {
    const d = db();
    // ?season=2 로 지난 시즌 기록도 조회 가능(보존된 아카이브). 미지정 시 현재 시즌.
    // ?difficulty=easy|hard 로 난이도별 랭킹을 분리 조회한다(미지정 시 시즌 전체).
    const url = new URL(request.url);
    const seasonParam = url.searchParams.get('season');
    const season = seasonParam ? Math.floor(Number(seasonParam)) : CURRENT_SEASON;
    const s = Number.isFinite(season) && season > 0 ? season : CURRENT_SEASON;
    const difficulty = normalizeDifficulty(url.searchParams.get('difficulty'));
    return json({ scores: await topScores(d, s, difficulty), season: s, difficulty });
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
      difficulty?: unknown;
    } | null;
    if (!body) return json({ error: '잘못된 요청입니다.' }, 400);

    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const name = (rawName || '익명 생존자').slice(0, 16);
    const seconds = Number(body.seconds);
    const kills = Math.max(0, Math.floor(Number(body.kills) || 0));
    const level = Math.max(1, Math.floor(Number(body.level) || 1));
    // 난이도 미지정/이상값은 'hard'로 처리(정상 클라이언트는 항상 easy|hard 전송).
    const difficulty = normalizeDifficulty(body.difficulty) ?? 'hard';
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 86400)
      return json({ error: '유효하지 않은 기록입니다.' }, 400);

    await d
      .prepare(
        `INSERT INTO scores (name, seconds, kills, level, season, difficulty, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(name, seconds, kills, level, CURRENT_SEASON, difficulty, Date.now())
      .run();

    const scores = await topScores(d, CURRENT_SEASON, difficulty);
    const rank =
      scores.findIndex(
        (s) => s.name === name && Math.abs(s.seconds - seconds) < 0.001,
      ) + 1;
    return json({ scores, rank: rank || null, difficulty });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
}
