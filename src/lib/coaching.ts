import type { Data } from './types.ts';
import { recommendations } from './review.ts';

export type CoachingPrompt = { topic: string; question: string; expected: string; rubric: string[] };
export type ConceptualReview = { id: string; topic: string; question: string; answer: string; score: number; passed: boolean; source: 'fo-text' | 'browser-voice'; at: string };

const curated: Record<string, CoachingPrompt> = {
  'two pointers': { topic: 'two pointers', question: 'When is a two-pointer scan preferable to nested loops, and what invariant makes it correct?', expected: 'A monotonic relationship lets one pointer advance without revisiting discarded values; the invariant preserves the needed candidate range.', rubric: ['names the monotonic/ordered condition', 'states a loop invariant', 'connects it to linear time'] },
  'hash map': { topic: 'hash map', question: 'Why can a hash map reduce a pair-sum search from quadratic to linear time, and what trade-off does that introduce?', expected: 'Store values already seen and look up the complement in expected constant time, trading O(n) extra space for O(n) expected time.', rubric: ['complement lookup', 'expected O(n) time', 'O(n) space trade-off'] },
  recursion: { topic: 'recursion', question: 'What are the two essential parts of a correct recursive solution, and why must the recursive call make progress?', expected: 'A base case stops recursion and a progress-making recursive case reduces the problem toward it.', rubric: ['base case', 'progress/reduction', 'termination or correctness'] },
};
const fallback = (topic: string): CoachingPrompt => ({ topic, question: `Explain the key invariant or trade-off behind ${topic} as if answering a technical interviewer.`, expected: `A clear definition, the core invariant or trade-off, and the relevant complexity/correctness consequence for ${topic}.`, rubric: ['clear definition', 'core invariant or trade-off', 'complexity or correctness consequence'] });
export type ReviewPriority = { topic: string; passed: boolean; due_at: string; created_at: string };
function passedReviewDefers(problem: Data['problems'][number], review: ReviewPriority | undefined, now: Date) {
  if (!review?.passed || Date.parse(review.due_at) <= now.getTime()) return false;
  const lastAttempt = problem.attempts.at(-1);
  return !lastAttempt || Date.parse(lastAttempt.at) <= Date.parse(review.created_at);
}
export function coachingTopic(data: Data, now = new Date(), reviews: ReviewPriority[] = []) {
  const latest = new Map<string, ReviewPriority>();
  for (const entry of [...reviews].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))) {
    if (!latest.has(entry.topic.toLowerCase())) latest.set(entry.topic.toLowerCase(), entry);
  }
  const candidates = data.problems.map(problem => {
    const topic = problem.topics.find(Boolean) ?? problem.title;
    const concept = latest.get(topic.toLowerCase());
    // A passing conceptual review owns this topic until its review date unless
    // newer coding practice supplies fresh evidence that it needs attention.
    if (passedReviewDefers(problem, concept, now)) return undefined;
    const last = problem.attempts.at(-1);
    const due = recommendations([problem], now)[0];
    const weak = last?.outcome === 'failed' || last?.outcome === 'hints' || (last && last.confidence <= 2);
    const conceptualDue = !!concept && Date.parse(concept.due_at) <= now.getTime();
    if (!due && !weak && !conceptualDue) return undefined;
    return { problem, prompt: curated[topic.toLowerCase()] ?? fallback(topic),
      reason: conceptualDue ? 'Your conceptual review is due.' : concept && !concept.passed ? 'Revisit the gaps in your last conceptual answer.' : due?.reason ?? 'Build confidence after your recent practice.',
      priority: (conceptualDue ? 100 : concept && !concept.passed ? 80 : 0) + (due?.score ?? (weak ? 50 : 0)) };
  }).filter((item): item is NonNullable<typeof item> => !!item);
  return candidates.sort((a,b)=>b.priority-a.priority)[0];
}
export function coachingInstructions(data: Data, demo = false, selected = coachingTopic(data)) { if (!selected) return; const { prompt, reason } = selected; return `${demo ? 'DEMO ADAPTIVE COACHING: explicitly requested by the user. ' : ''}You are Ryluno Adaptive Coaching. Ask exactly this short conceptual interview question about the user’s weak or overdue topic, then wait for their answer: “${prompt.question}”\nTopic: ${prompt.topic}. Why now: ${reason}\nExpected answer: ${prompt.expected}\nEvaluation rubric: ${prompt.rubric.join('; ')}.\nAfter the user answers, evaluate only this conceptual answer against the rubric. Reply with a concise score from 0-3, which rubric points were met, and one correction. Do not claim a coding problem was solved, do not change schedules, and do not contact anyone outside this Fo conversation.`; }
export function evaluateConceptualAnswer(prompt: CoachingPrompt, answer: string): Pick<ConceptualReview, 'score'|'passed'> { const lower = answer.toLowerCase(); const hits = prompt.rubric.filter(item => item.split(/\s+/).some(word => word.length > 4 && lower.includes(word.toLowerCase()))).length; const score = Math.min(3, Math.round(hits / Math.max(1, prompt.rubric.length) * 3)); return { score, passed: score >= 2 }; }
export function promptFromRequest(row: { coaching_topic?: string|null; coaching_question?: string|null; coaching_expected?: string|null; coaching_rubric?: unknown }): CoachingPrompt | undefined {
  if (typeof row.coaching_topic !== 'string' || typeof row.coaching_question !== 'string' || typeof row.coaching_expected !== 'string' || !Array.isArray(row.coaching_rubric) || !row.coaching_rubric.every(x => typeof x === 'string')) return;
  return { topic: row.coaching_topic, question: row.coaching_question, expected: row.coaching_expected, rubric: row.coaching_rubric };
}
