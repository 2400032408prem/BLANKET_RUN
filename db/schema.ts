import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const drives = sqliteTable("drives", {
  id: text("id").primaryKey(),
  revision: integer("revision").notNull(),
  data: text("data").notNull(),
});
