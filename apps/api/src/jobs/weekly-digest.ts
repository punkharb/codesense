import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { streakForUser } from '../services/streaks.js';
import { getEmailProvider } from '../services/auth/email-provider.js';
import { loadEnv } from '../lib/env.js';
import { logger } from '../lib/logger.js';

interface DigestStats {
  sent: number;
  skipped: number;
  errors: number;
}

export async function runWeeklyDigest(): Promise<DigestStats> {
  const env = loadEnv();
  const stats: DigestStats = { sent: 0, skipped: 0, errors: 0 };
  const optedIn = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.emailDigestOptIn, true));

  const provider = getEmailProvider();

  for (const user of optedIn) {
    try {
      const streak = await streakForUser(user.id);
      const dashboardUrl = `${env.PUBLIC_WEB_URL}/dashboard`;
      const dailyUrl = `${env.PUBLIC_WEB_URL}/daily`;
      const status =
        streak.current === 0
          ? "Your streak is broken — knock today's problem out to restart it."
          : `You're on a ${streak.current}-day streak. Best ever: ${streak.best}.`;
      await provider.send({
        to: user.email,
        subject: 'Your CodeSense week',
        text: `Hi ${user.displayName ?? user.slug},

${status}

Today's daily problem: ${dailyUrl}
Dashboard: ${dashboardUrl}

To stop these emails, turn off the digest toggle in settings.`,
        html: `<p>Hi ${user.displayName ?? user.slug},</p>
<p>${status}</p>
<p><a href="${dailyUrl}">Today's daily problem</a> · <a href="${dashboardUrl}">Dashboard</a></p>
<p style="color:#888">To stop these emails, turn off the digest toggle in settings.</p>`,
      });
      stats.sent += 1;
    } catch (err) {
      stats.errors += 1;
      logger.error({ err, userId: user.id }, 'digest send failed');
    }
  }

  if (optedIn.length === 0) stats.skipped = 0;
  logger.info(stats, 'weekly digest complete');
  return stats;
}

const isMain = process.argv[1] && import.meta.url.includes(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  runWeeklyDigest()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error({ err }, 'digest fatal');
      process.exit(1);
    });
}
