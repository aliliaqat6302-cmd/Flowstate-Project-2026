import { readFile } from "node:fs/promises";
import pg from "pg";

const { Pool } = pg;
let pool;

function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error("Set DATABASE_URL in server/.env to your PostgreSQL connection string");
    }
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 5000,
    });
    pool.on("error", (err) => console.error("[db] PostgreSQL pool error:", err.message));
  }
  return pool;
}

export const db = {
  query(text, values) {
    return getPool().query(text, values);
  },
};

export async function withTransaction(work) {
  const client = await getPool().connect();
  let releaseError;
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      releaseError = rollbackError;
    }
    throw err;
  } finally {
    client.release(releaseError);
  }
}

export async function connectDB() {
  const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
  await withTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(1285670912, 1)");
    await client.query(schema);
  });
  console.log("[db] connected to PostgreSQL");
}

export async function disconnectDB() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
