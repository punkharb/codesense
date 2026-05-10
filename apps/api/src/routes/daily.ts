import { Hono } from 'hono';
import { getDailyForDate, todayUtcDate } from '../services/daily.js';
import { HttpError } from '../lib/http-error.js';

export const daily = new Hono();

daily.get('/today', async (c) => {
  const entry = await getDailyForDate(todayUtcDate());
  if (!entry) throw new HttpError(404, 'no_daily', 'NOT_FOUND');
  return c.json(entry);
});
