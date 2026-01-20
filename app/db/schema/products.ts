import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const products = sqliteTable('products', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  price: real('price').notNull(),
  thumbnailUrl: text('thumbnail_url').notNull(),
  dimensions: text('dimensions', { mode: 'json' }).$type<{
    width: number;
    height: number;
    depth: number;
  }>().notNull(),
  model3DUrl: text('model_3d_url').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date())
});

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
