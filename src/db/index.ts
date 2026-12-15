import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import * as schema from "./schema";

type DbClient = ReturnType<typeof drizzlePg<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __propmartDb?: DbClient;
  __propmartPool?: Pool;
  __propmartPglite?: PGlite;
  __propmartInitPromise?: Promise<void>;
};

function getClient(): DbClient {
  if (globalForDb.__propmartDb) return globalForDb.__propmartDb;

  if (process.env.DATABASE_URL) {
    const isLocal =
      process.env.DATABASE_URL.includes("localhost") ||
      process.env.DATABASE_URL.includes("127.0.0.1");
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
    globalForDb.__propmartPool = pool;
    globalForDb.__propmartDb = drizzlePg(pool, { schema });
    return globalForDb.__propmartDb;
  }

  const dataDir = path.join(process.cwd(), ".pgdata");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const pglite = new PGlite(dataDir);
  globalForDb.__propmartPglite = pglite;
  globalForDb.__propmartDb = drizzlePglite(pglite, { schema }) as unknown as DbClient;
  return globalForDb.__propmartDb;
}

export const db = new Proxy({} as DbClient, {
  get(_target, prop) {
    const client = getClient();
    const val = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof val === "function" ? val.bind(client) : val;
  },
});

export async function execRawSql(sqlText: string): Promise<void> {
  getClient();
  if (globalForDb.__propmartPool) {
    await globalForDb.__propmartPool.query(sqlText);
  } else if (globalForDb.__propmartPglite) {
    await globalForDb.__propmartPglite.exec(sqlText);
  }
}

export async function ensureDbInitialized(): Promise<void> {
  if (!globalForDb.__propmartInitPromise) {
    globalForDb.__propmartInitPromise = (async () => {
      const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
      if (fs.existsSync(migrationsDir)) {
        const files = fs
          .readdirSync(migrationsDir)
          .filter((f) => f.endsWith(".sql"))
          .sort();
        for (const file of files) {
          const sqlText = fs.readFileSync(path.join(migrationsDir, file), "utf8");
          await execRawSql(sqlText);
        }
      }
      const { seedDatabaseIfEmpty } = await import("./seed-data");
      await seedDatabaseIfEmpty();
      const { backfillV2DataIfNeeded } = await import("./backfill-v2");
      await backfillV2DataIfNeeded();
    })();
  }
  await globalForDb.__propmartInitPromise;
}
