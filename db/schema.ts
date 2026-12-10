import { sql } from 'drizzle-orm';
import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
export const settings = sqliteTable('settings', { key: text('key').primaryKey(), value: text('value').notNull() });
export const clients = sqliteTable('clients', {
 id: text('id').primaryKey(), name: text('name').notNull(), cpf: text('cpf').notNull(), email: text('email').notNull().default(''), phone: text('phone').notNull().default(''), archived: integer('archived').notNull().default(0), createdAt: text('created_at').notNull(),
}, t => [uniqueIndex('clients_active_cpf').on(t.cpf).where(sql`${t.archived} = 0`)]);
export const works = sqliteTable('works', {
 id: text('id').primaryKey(), title: text('title').notNull(), author: text('author').notNull(), type: text('type').notNull(), publisher: text('publisher').notNull().default(''), year: integer('year'), category: text('category').notNull().default('Literatura'), description: text('description').notNull().default(''), coverColor: text('cover_color').notNull().default('#315c51'), archived: integer('archived').notNull().default(0), createdAt: text('created_at').notNull(),
});
export const items = sqliteTable('items', {
 id: text('id').primaryKey(), workId: text('work_id').notNull().references(()=>works.id), code: text('code').notNull().unique(), removedAt: text('removed_at'), reason: text('reason'), createdAt: text('created_at').notNull(),
}, t=>[index('items_work').on(t.workId)]);
export const loans = sqliteTable('loans', {
 id: text('id').primaryKey(), clientId: text('client_id').notNull().references(()=>clients.id), itemId: text('item_id').notNull().references(()=>items.id), workId: text('work_id').notNull().references(()=>works.id), borrowedAt: text('borrowed_at').notNull(), returnedAt: text('returned_at'),
}, t=>[uniqueIndex('loans_one_open_per_item').on(t.itemId).where(sql`${t.returnedAt} IS NULL`),index('loans_client').on(t.clientId)]);
export const reservations = sqliteTable('reservations', {
 id: text('id').primaryKey(), clientId: text('client_id').notNull().references(()=>clients.id), workId: text('work_id').notNull().references(()=>works.id), status: text('status').notNull().default('active'), createdAt: text('created_at').notNull(), closedAt: text('closed_at'),
}, t=>[uniqueIndex('reservations_one_active').on(t.clientId,t.workId).where(sql`${t.status} = 'active'`)]);
export const activity = sqliteTable('activity', {id:text('id').primaryKey(),action:text('action').notNull(),message:text('message').notNull(),createdAt:text('created_at').notNull()});
