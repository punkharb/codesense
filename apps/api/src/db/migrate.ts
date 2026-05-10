import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { db, rawSqlite } from './client.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(__dirname, '../../drizzle');

interface SqliteRow {
  name: string;
}

function listTables(): string[] {
  const rows = rawSqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all() as SqliteRow[];
  return rows.map((r) => r.name);
}

function bootstrapBaseline(): void {
  const tables = listTables();
  const hasLegacy =
    tables.includes('battles') ||
    tables.includes('submissions') ||
    tables.includes('generated_problems');
  if (!hasLegacy) return;

  const migrations = readMigrationFiles({ migrationsFolder });
  if (migrations.length === 0) return;
  const baseline = migrations[0];
  if (!baseline) return;

  rawSqlite
    .prepare(
      'CREATE TABLE IF NOT EXISTS `__drizzle_migrations` (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric)',
    )
    .run();
  // Drizzle's migrator compares stored created_at to the journal's folderMillis.
  // Stamp the baseline at exactly its folderMillis so subsequent migrations apply.
  rawSqlite.prepare('DELETE FROM `__drizzle_migrations` WHERE hash = ?').run(baseline.hash);
  rawSqlite
    .prepare('INSERT INTO `__drizzle_migrations` (hash, created_at) VALUES (?, ?)')
    .run(baseline.hash, baseline.folderMillis);
}

export function runMigrations(): void {
  bootstrapBaseline();
  migrate(db, { migrationsFolder });
}

const isMain = process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]));
if (isMain) {
  runMigrations();
  console.log('[db] migrations applied');
  process.exit(0);
}
