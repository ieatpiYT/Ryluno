import test from 'node:test';
import assert from 'node:assert/strict';
import { coachingTopic, evaluateConceptualAnswer } from '../src/lib/coaching.ts';
import { emptyData } from '../src/lib/types.ts';

test('adaptive coaching chooses an overdue topic', () => {
  const data = emptyData();
  data.problems = [{ id: 'p', title: 'Two Sum', url: '', topics: ['hash map'], difficulty: 'Easy', attempts: [{ id: 'a', at: '2020-01-01T00:00:00.000Z', minutes: 10, outcome: 'failed', confidence: 1, notes: '' }] }];
  assert.equal(coachingTopic(data, new Date('2020-01-03T00:00:00.000Z'))?.prompt.topic, 'hash map');
});

test('conceptual answers are scored separately from coding attempts', () => {
  const data = emptyData();
  data.problems = [{ id: 'p', title: 'Two Sum', url: '', topics: ['hash map'], difficulty: 'Easy', attempts: [] }];
  const prompt = coachingTopic(data, new Date())!.prompt;
  assert.equal(evaluateConceptualAnswer(prompt, 'I use complement lookup in expected O(n) time with O(n) space.').passed, true);
  assert.equal(evaluateConceptualAnswer(prompt, 'I would try things until it works.').passed, false);
});

test('recent weak practice is eligible before its coding review is due', () => {
 const data=emptyData();
 data.problems=[{id:'p',title:'Two Sum',url:'',topics:['hash map'],difficulty:'Easy',attempts:[{id:'a',at:'2026-11-30T12:00:00Z',minutes:10,outcome:'failed',confidence:3,notes:''}]}];
 assert.equal(coachingTopic(data,new Date('2026-11-30T12:01:00Z'))?.prompt.topic,'hash map');
});

test('conceptual results change future coaching without changing coding history', () => {
 const data=emptyData();
 data.problems=[{id:'p',title:'Two Sum',url:'',topics:['hash map'],difficulty:'Easy',attempts:[]}];
 const reviews=[{topic:'hash map',passed:true,created_at:'2026-11-30T12:00:00Z',due_at:'2026-12-07T12:00:00Z'}];
 assert.equal(coachingTopic(data,new Date('2026-12-01T12:00:00Z'),reviews),undefined);
 assert.equal(coachingTopic(data,new Date('2026-12-08T12:00:00Z'),reviews)?.reason,'Your conceptual review is due.');
 assert.equal(data.problems[0].attempts.length,0);
});

test('a passed live review defers the same weak topic when its attempt is older', () => {
 const data=emptyData();
 data.problems=[{id:'p',title:'Pair Sum — release coaching demo',url:'',topics:['Hash map'],difficulty:'Easy',attempts:[{id:'a',at:'2026-12-02T04:23:58.605Z',minutes:25,outcome:'failed',confidence:3,notes:'Release verification fixture'}]}];
 const reviews=[{topic:'hash map',passed:true,created_at:'2026-12-02T04:25:50.03667+00:00',due_at:'2026-12-09T04:25:50.004+00:00'}];
 assert.equal(coachingTopic(data,new Date('2026-12-02T04:27:00Z'),reviews),undefined);
});
