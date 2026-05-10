import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { HttpError } from '../lib/http-error.js';

export const og = new Hono();

const W = 1200;
const H = 630;

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function radarPoints(values: number[], cx: number, cy: number, r: number): string {
  return values
    .map((v, i) => {
      const angle = (Math.PI * 2 * i) / values.length - Math.PI / 2;
      const ratio = Math.max(0, Math.min(100, v)) / 100;
      const x = cx + Math.cos(angle) * r * ratio;
      const y = cy + Math.sin(angle) * r * ratio;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function ringPoints(values: number, scale: number, cx: number, cy: number, r: number): string {
  const out = [];
  for (let i = 0; i < values; i++) {
    const angle = (Math.PI * 2 * i) / values - Math.PI / 2;
    out.push(`${cx + Math.cos(angle) * r * scale},${cy + Math.sin(angle) * r * scale}`);
  }
  return out.join(' ');
}

og.get('/result/:id', async (c) => {
  const rows = await db
    .select()
    .from(schema.submissions)
    .where(eq(schema.submissions.id, c.req.param('id')))
    .limit(1);
  const row = rows[0];
  if (!row) throw new HttpError(404, 'submission_not_found', 'NOT_FOUND');

  const breakdown = row.qualityBreakdown as Record<string, number>;
  const order = ['correctness', 'complexity', 'readability', 'edgeCases', 'idiomatic'];
  const values = order.map((k) => breakdown[k] ?? 0);
  const radarCx = W - 240;
  const radarCy = H / 2;
  const radarR = 180;

  const score = row.qualityScore;
  const scoreColor = score >= 80 ? '#34d399' : score >= 50 ? '#facc15' : '#ef4444';

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#1a1a25"/>
  <text x="60" y="80" font-family="JetBrains Mono, monospace" font-size="22" fill="#888" letter-spacing="3">CODESENSE · QUALITY ${score}</text>
  <text x="60" y="180" font-family="Inter, sans-serif" font-size="56" font-weight="600" fill="#f5f3ed">${escapeXml(row.problemTitle.slice(0, 36))}</text>
  <text x="60" y="240" font-family="JetBrains Mono, monospace" font-size="22" fill="#888">${row.language} · ${row.problemSource}</text>
  <text x="60" y="${H - 220}" font-family="Inter, sans-serif" font-size="180" font-weight="700" fill="${scoreColor}">${score}</text>
  <text x="60" y="${H - 160}" font-family="JetBrains Mono, monospace" font-size="20" fill="#aaa">/ 100</text>
  ${[0.25, 0.5, 0.75, 1]
    .map(
      (s) =>
        `<polygon points="${ringPoints(5, s, radarCx, radarCy, radarR)}" fill="none" stroke="#3a3a48" stroke-width="1"/>`,
    )
    .join('\n  ')}
  <polygon points="${radarPoints(values, radarCx, radarCy, radarR)}" fill="rgba(232,184,109,0.25)" stroke="#e8b86d" stroke-width="2"/>
  <text x="60" y="${H - 60}" font-family="JetBrains Mono, monospace" font-size="18" fill="#666">codesense.app · the code judge that scores how you think</text>
</svg>`;

  c.header('Content-Type', 'image/svg+xml');
  c.header('Cache-Control', 'public, s-maxage=86400, max-age=600');
  return c.body(svg);
});

og.get('/battle/:id', async (c) => {
  const rows = await db
    .select()
    .from(schema.battles)
    .where(eq(schema.battles.id, c.req.param('id')))
    .limit(1);
  const row = rows[0];
  if (!row) throw new HttpError(404, 'battle_not_found', 'NOT_FOUND');

  const hostName = row.hostDisplayName ?? 'host';
  const oppName = row.opponentDisplayName ?? 'opponent';
  const hostScore = row.hostScore ?? 0;
  const oppScore = row.opponentScore ?? 0;
  const open = row.status !== 'complete';
  const hostWin = row.winnerSessionId === row.hostSessionId;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#1a1a25"/>
  <text x="60" y="80" font-family="JetBrains Mono, monospace" font-size="22" fill="#888" letter-spacing="3">CODESENSE · BATTLE ${row.status.toUpperCase()}</text>
  <text x="60" y="180" font-family="Inter, sans-serif" font-size="56" font-weight="600" fill="#f5f3ed">${escapeXml(hostName)} <tspan fill="#888">vs</tspan> ${escapeXml(oppName)}</text>
  <text x="60" y="240" font-family="JetBrains Mono, monospace" font-size="22" fill="#888">${row.language} · ${row.difficulty}</text>
  ${open ? '' : `<text x="60" y="${H - 220}" font-family="Inter, sans-serif" font-size="120" font-weight="700" fill="${hostWin ? '#e8b86d' : '#888'}">${hostScore}<tspan fill="#888"> · </tspan><tspan fill="${!hostWin && row.winnerSessionId === row.opponentSessionId ? '#e8b86d' : '#888'}">${oppScore}</tspan></text>`}
  ${open ? `<text x="60" y="${H - 240}" font-family="Inter, sans-serif" font-size="64" font-weight="600" fill="#e8b86d">Battle waiting · open the link to play</text>` : ''}
  <text x="60" y="${H - 60}" font-family="JetBrains Mono, monospace" font-size="18" fill="#666">codesense.app · async coding duels · AI-graded</text>
</svg>`;

  c.header('Content-Type', 'image/svg+xml');
  c.header('Cache-Control', 'public, s-maxage=300, max-age=60');
  return c.body(svg);
});
