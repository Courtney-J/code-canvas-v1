import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const chatMessages = sqliteTable('chat_messages', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  chatId: text('chat_id').notNull(),
  content: text('content').notNull(),
  role: text('role').notNull(),
  userId: text('user_id'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date())
}, (table) => ({
  chatIdIdx: index('chat_id_idx').on(table.chatId),
  createdAtIdx: index('created_at_idx').on(table.createdAt)
}));

export type ChatMessage = typeof chatMessages.$inferSelect;
export type NewChatMessage = typeof chatMessages.$inferInsert;
