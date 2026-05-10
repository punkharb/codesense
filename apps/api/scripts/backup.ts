import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { logger } from '../src/lib/logger.js';

const dbPath = process.env.DATABASE_FILE
  ? path.resolve(process.env.DATABASE_FILE)
  : path.resolve(process.cwd(), '../../data/codesense.db');
const backupDir = path.resolve(path.dirname(dbPath), 'backups');

const KEEP_DAILY = 7;
const KEEP_WEEKLY = 4;

function ensureDir(p: string): void {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function safeStamp(now = new Date()): string {
  return now.toISOString().replace(/[:.]/g, '-');
}

function pruneByPattern(dir: string, prefix: string, keep: number): void {
  if (!fs.existsSync(dir)) return;
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(prefix) && f.endsWith('.db'))
    .map((f) => ({ f, mtime: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  for (const old of files.slice(keep)) {
    fs.unlinkSync(path.join(dir, old.f));
    logger.info({ file: old.f }, 'pruned old backup');
  }
}

function main(): void {
  if (!fs.existsSync(dbPath)) {
    logger.warn({ dbPath }, 'no DB file to back up');
    return;
  }
  ensureDir(backupDir);

  const stamp = safeStamp();
  const isMonday = new Date().getUTCDay() === 1;
  const dailyName = `daily-${stamp}.db`;
  const dailyPath = path.join(backupDir, dailyName);
  fs.copyFileSync(dbPath, dailyPath);
  logger.info({ dailyPath }, 'daily backup written');

  if (isMonday) {
    const weeklyName = `weekly-${stamp}.db`;
    fs.copyFileSync(dbPath, path.join(backupDir, weeklyName));
    logger.info({ weeklyName }, 'weekly backup written');
  }

  pruneByPattern(backupDir, 'daily-', KEEP_DAILY);
  pruneByPattern(backupDir, 'weekly-', KEEP_WEEKLY);
}

main();
