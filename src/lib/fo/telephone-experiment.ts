import type { Data } from '../types';

export const TELEPHONE_RECIPIENT = 'The verified phone number on your authenticated Fo account (you only)';
const MIN_LEAD_MS = 5 * 60_000;
const MAX_LEAD_MS = 7 * 24 * 60 * 60_000;

export type TelephoneCoachingPreview = {
  recipient: string;
  purpose: string;
  scheduledAt: string;
  timezone: string;
  instructions: string;
};

export function validateTelephoneSchedule(value: unknown, timezone: string, now = new Date()) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    throw new Error('Choose an exact scheduled time with a UTC offset.');
  }
  try { new Intl.DateTimeFormat('en', { timeZone: timezone }).format(now); }
  catch { throw new Error('The saved study timezone is invalid.'); }
  const scheduled = new Date(value);
  const lead = scheduled.getTime() - now.getTime();
  if (!Number.isFinite(scheduled.getTime()) || lead < MIN_LEAD_MS || lead > MAX_LEAD_MS) {
    throw new Error('Choose a time from 5 minutes to 7 days from now.');
  }
  return scheduled.toISOString();
}

export function telephoneCoachingPreview(data: Data, scheduledAt: string): TelephoneCoachingPreview {
  const attempts = data.problems.flatMap(problem => problem.attempts.map(attempt => ({
    at: attempt.at,
    title: problem.title,
    topics: problem.topics,
    outcome: attempt.outcome,
    confidence: attempt.confidence,
  }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4);
  if (!attempts.length) throw new Error('Record at least one practice attempt before preparing telephone coaching.');
  const history = attempts.map(attempt =>
    `${attempt.title} [${attempt.topics.join(', ') || 'no topic'}]: ${attempt.outcome}, confidence ${attempt.confidence}/5 at ${attempt.at}`
  ).join('; ');
  const purpose = `A concise 5-minute study coaching call grounded in recent Ryluno practice: ${history}. Ask the user to explain one key invariant from a recent weak topic, connect it to a recovered topic when useful, and finish with one small next practice commitment.`;
  const localTime = new Intl.DateTimeFormat('en-CA', {
    timeZone: data.settings.timezone,
    dateStyle: 'full',
    timeStyle: 'long',
  }).format(new Date(scheduledAt));
  const instructions = [
    'Schedule exactly one outbound telephone call. This is a narrow Ryluno telephone coaching experiment.',
    `Recipient: ${TELEPHONE_RECIPIENT}.`,
    `Scheduled time: ${scheduledAt} (${localTime}, ${data.settings.timezone}).`,
    `Purpose: ${purpose}`,
    `Study plan: ${data.settings.goal} sessions per week, ${data.settings.length} minutes each.`,
    'The user explicitly approved this exact recipient, purpose, and scheduled time in Ryluno immediately before this request was sent.',
    'Place the call at the scheduled time even if Ryluno and this MCP client are closed.',
    'Do not create a recurring schedule. Do not call or contact anyone else. Do not text, email, change calendars, make purchases, or retrieve/store a transcript for Ryluno.',
    'If the verified self phone number is unavailable or one-time outbound scheduling is unsupported, do not take another action; reply with the limitation.',
  ].join('\n');
  return { recipient: TELEPHONE_RECIPIENT, purpose, scheduledAt, timezone: data.settings.timezone, instructions };
}
