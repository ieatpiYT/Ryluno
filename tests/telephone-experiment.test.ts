import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData } from '../src/lib/types.ts';
import { TELEPHONE_RECIPIENT, telephoneCoachingPreview, validateTelephoneSchedule } from '../src/lib/fo/telephone-experiment.ts';

test('telephone experiment requires an exact near-term offset time', () => {
  const now = new Date('2026-12-02T06:00:00Z');
  assert.equal(validateTelephoneSchedule('2026-12-02T10:00:00-05:00', 'America/Toronto', now), '2026-12-02T15:00:00.000Z');
  assert.throws(() => validateTelephoneSchedule('2026-12-02T10:00:00', 'America/Toronto', now));
  assert.throws(() => validateTelephoneSchedule('2026-12-10T10:00:00-05:00', 'America/Toronto', now));
});

test('telephone preview uses actual study history and keeps the task one-time and self-only', () => {
  const data = emptyData();
  data.settings.timezone = 'America/Toronto';
  data.settings.goal = 3;
  data.settings.length = 25;
  data.problems = [
    {
      id: 'pair-sum',
      title: 'Pair Sum',
      url: '',
      topics: ['Hash map'],
      difficulty: 'Easy',
      attempts: [{ id: 'a1', at: '2026-12-02T04:23:58.605Z', minutes: 25, outcome: 'failed', confidence: 3, notes: '' }],
    },
    {
      id: 'binary-search',
      title: 'Binary Search',
      url: '',
      topics: ['Binary search'],
      difficulty: 'Easy',
      attempts: [{ id: 'a2', at: '2026-12-02T04:01:00.152Z', minutes: 25, outcome: 'independent', confidence: 3, notes: '' }],
    },
  ];
  const preview = telephoneCoachingPreview(data, '2026-12-02T15:00:00.000Z');
  assert.equal(preview.recipient, TELEPHONE_RECIPIENT);
  assert.match(preview.purpose, /Pair Sum.*failed/);
  assert.match(preview.purpose, /Binary Search.*independent/);
  assert.match(preview.instructions, /exactly one outbound telephone call/i);
  assert.match(preview.instructions, /explicitly approved this exact recipient, purpose, and scheduled time/i);
  assert.match(preview.instructions, /even if Ryluno and this MCP client are closed/i);
  assert.match(preview.instructions, /Do not create a recurring schedule/i);
  assert.match(preview.instructions, /Do not call or contact anyone else/i);
  assert.match(preview.instructions, /Do not.*retrieve\/store a transcript/i);
});

test('telephone preview requires practice history', () => {
  assert.throws(() => telephoneCoachingPreview(emptyData(), '2026-12-02T15:00:00.000Z'));
});
