import { sqliteTable, integer, real, text, index } from 'drizzle-orm/sqlite-core';
import { desc, asc } from 'drizzle-orm';
export const scores = sqliteTable('scores', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  seconds: real('seconds').notNull(),
  kills: integer('kills').notNull().default(0),
  level: integer('level').notNull().default(1),
  createdAt: integer('created_at').notNull(),
}, (table) => [index('scores_ranking_idx').on(desc(table.seconds), asc(table.createdAt))]);
