import fs from 'node:fs';
import path from 'node:path';
import { Resend } from 'resend';
import { loadEnv } from '../../lib/env.js';
import { logger } from '../../lib/logger.js';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailProvider {
  send(input: SendEmailInput): Promise<void>;
}

const STUB_LOG_FILE = path.resolve(process.cwd(), '../../data/auth-links.log');

class StubEmailProvider implements EmailProvider {
  async send(input: SendEmailInput): Promise<void> {
    logger.warn(
      { to: input.to, subject: input.subject, body: input.text },
      '[email/stub] would send',
    );
    try {
      fs.mkdirSync(path.dirname(STUB_LOG_FILE), { recursive: true });
      fs.appendFileSync(
        STUB_LOG_FILE,
        `\n[${new Date().toISOString()}] to=${input.to} subject=${input.subject}\n${input.text}\n`,
      );
    } catch {
      // best-effort
    }
  }
}

class ResendEmailProvider implements EmailProvider {
  private client: Resend;
  private from: string;
  constructor(apiKey: string, from: string) {
    this.client = new Resend(apiKey);
    this.from = from;
  }
  async send(input: SendEmailInput): Promise<void> {
    const result = await this.client.emails.send({
      from: this.from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    if (result.error) {
      throw new Error(`Resend send failed: ${result.error.message}`);
    }
  }
}

let cached: EmailProvider | null = null;

export function getEmailProvider(): EmailProvider {
  if (cached) return cached;
  const env = loadEnv();
  if (env.EMAIL_PROVIDER === 'resend' && env.RESEND_API_KEY) {
    cached = new ResendEmailProvider(env.RESEND_API_KEY, env.EMAIL_FROM);
  } else {
    cached = new StubEmailProvider();
  }
  logger.info({ provider: env.EMAIL_PROVIDER }, '[email] provider selected');
  return cached;
}
