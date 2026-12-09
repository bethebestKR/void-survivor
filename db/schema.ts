import { sqliteTable, integer, real, text, index } from 'drizzle-orm/sqlite-core';
import { desc, asc } from 'drizzle-orm';
export const scores = sqliteTable('scores', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  seconds: real('seconds').notNull(),
  kills: integer('kills').notNull().default(0),
  level: integer('level').notNull().default(1),
  // 시즌 구분. 기존 기록은 마이그레이션에서 2로 백필되어 보존되고, 새 기록은 현재 시즌으로 저장된다.
  season: integer('season').notNull().default(2),
  // 난이도(랭킹 분리 키). 'easy' | 'hard'. 난이도 도입 이전 기록은 'normal'로 백필되어 별도 보존된다.
  difficulty: text('difficulty').notNull().default('normal'),
  createdAt: integer('created_at').notNull(),
}, (table) => [
  index('scores_ranking_idx').on(desc(table.seconds), asc(table.createdAt)),
  index('scores_season_idx').on(table.season, desc(table.seconds), asc(table.createdAt)),
  index('scores_mode_idx').on(table.season, table.difficulty, desc(table.seconds), asc(table.createdAt)),
]);

// 특성/무기 선택 로그: 추후 밸런스 패치 분석용(어떤 특성이 어느 등급·레벨에서 선택되는지).
export const picks = sqliteTable('picks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  runId: text('run_id').notNull(), // 한 판을 묶는 클라이언트 생성 id
  pickId: text('pick_id').notNull(), // 선택한 특성/무기 id (예: 'damage', 'frost')
  pickKind: text('pick_kind').notNull(), // 'weapon' | 'stat'
  rarity: integer('rarity').notNull().default(0), // 0 일반 · 1 희귀 · 2 영웅 · 3 전설
  level: integer('level').notNull().default(1), // 선택 시 플레이어 레벨
  gameTime: real('game_time').notNull().default(0), // 선택 시 생존 시간(초)
  createdAt: integer('created_at').notNull(),
}, (table) => [index('picks_pick_idx').on(table.pickId, table.rarity)]);

// 사이트 설정 키-값 저장소. 배포 없이 바꾸고 싶은 문구 등을 담는다(예: 시즌 황제 명언).
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at').notNull(),
});
