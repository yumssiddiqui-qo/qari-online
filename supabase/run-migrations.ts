import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

async function main() {
  const connectionString =
    process.env.DIRECT_URL ||
    process.env.DATABASE_URL?.replace(":6543/", ":5432/").replace("?pgbouncer=true", "");

  if (!connectionString) {
    console.error("Missing DIRECT_URL or DATABASE_URL");
    process.exit(1);
  }

  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  console.log("Connected to Postgres");

  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const { rows } = await client.query(
      "SELECT 1 FROM schema_migrations WHERE id = $1",
      [file]
    );
    if (rows.length) {
      console.log(`SKIP ${file} (already applied)`);
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    console.log(`APPLY ${file}...`);
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (id) VALUES ($1)", [file]);
      await client.query("COMMIT");
      console.log(`OK ${file}`);
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(`FAILED ${file}`);
      throw err;
    }
  }

  await client.end();
  console.log("All migrations complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
