import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { isNull } from "drizzle-orm";
import path from "node:path";
import { config } from "../config.js";
import * as schema from "./schema.js";

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });
export const db = drizzle(pool, { schema });
export { schema };

export async function migrateAndSeed(): Promise<string> {
  await migrate(db, { migrationsFolder: path.resolve("drizzle") });
  const roots = await db.select().from(schema.folders).where(isNull(schema.folders.parentId));
  if (roots.length) return roots[0].id;
  const [root] = await db.insert(schema.folders).values({ name: "ראשי" }).returning();
  return root.id;
}
