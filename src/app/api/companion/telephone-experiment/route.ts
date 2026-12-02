import { adminClient, requireUser, sameOrigin } from '@/lib/supabase/server';
import { dispatchText, digest, withFoLock } from '@/lib/fo/production';
import { seal, unseal } from '@/lib/fo/vault';
import { telephoneCoachingPreview, validateTelephoneSchedule, type TelephoneCoachingPreview } from '@/lib/fo/telephone-experiment';
import { validateData } from '@/lib/storage';

export const maxDuration = 60;
const json = (body: unknown, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
});
type Draft = { owner: string; preview: TelephoneCoachingPreview; expires: number };

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ message: 'Invalid origin' }, 403);
  try {
    const raw = await request.text();
    if (raw.length > 16_000) return json({ message: 'Request too large' }, 413);
    const body = raw ? JSON.parse(raw) : {};
    const { user } = await requireUser();
    const db = adminClient();
    return await withFoLock(user.id, async () => {
      if (body.action === 'prepare') {
        const { data: document, error } = await db.from('study_documents').select('data').eq('user_id', user.id).maybeSingle();
        if (error || !document) throw new Error('Could not load study context.');
        const data = validateData(document.data);
        const scheduledAt = validateTelephoneSchedule(body.scheduledAt, data.settings.timezone);
        const preview = telephoneCoachingPreview(data, scheduledAt);
        const ticket = seal({ owner: user.id, preview, expires: Date.now() + 10 * 60_000 } satisfies Draft, user.id);
        return json({ ticket, preview });
      }
      if (body.action !== 'send') return json({ message: 'Unsupported operation' }, 405);
      if (body.confirmed !== true || typeof body.ticket !== 'string') {
        throw new Error('Explicit approval of the exact telephone coaching preview is required.');
      }
      const draft = unseal<Draft>(body.ticket, user.id);
      if (draft.owner !== user.id || draft.expires < Date.now()) throw new Error('The telephone coaching preview expired.');
      const approval = body.approval;
      if (!approval || approval.recipient !== draft.preview.recipient || approval.purpose !== draft.preview.purpose || approval.scheduledAt !== draft.preview.scheduledAt) {
        throw new Error('Approve the exact recipient, purpose, and scheduled time shown in the preview.');
      }
      const dedupeKey = `telephone-experiment:${digest(`${user.id}:${draft.preview.scheduledAt}:${draft.preview.purpose}`)}`;
      const { data: existing, error: existingError } = await db.from('fo_requests').select('id,status').eq('user_id', user.id).eq('dedupe_key', dedupeKey).maybeSingle();
      if (existingError) throw new Error('Could not verify duplicate protection.');
      if (existing) return json({ ok: false, duplicate: true, id: existing.id, status: existing.status, message: 'This exact one-time call request was already submitted and was not sent again.' });
      const { data: unresolved, error: pendingError } = await db.from('fo_requests').select('id,status').eq('user_id', user.id).in('status', ['sending', 'unknown', 'working', 'approval_required']);
      if (pendingError) throw new Error('Could not check pending Fo requests.');
      if (unresolved?.length) throw new Error('Resolve the existing Fo request before sending a telephone coaching test.');
      const { data: row, error: insertError } = await db.from('fo_requests').insert({
        user_id: user.id,
        dedupe_key: dedupeKey,
        kind: 'text',
        status: 'queued',
        instructions: draft.preview.instructions,
      }).select('id').single();
      if (insertError || !row) {
        if (insertError?.code === '23505') return json({ ok: false, duplicate: true, message: 'This exact one-time call request was already submitted and was not sent again.' });
        throw new Error('Could not reserve the one-time call request.');
      }
      await dispatchText(user.id, row.id);
      const { data: result, error: resultError } = await db.from('fo_requests').select('id,status,result').eq('user_id', user.id).eq('id', row.id).single();
      if (resultError) throw new Error('The request was sent, but its saved status could not be read.');
      return json({ ok: true, id: result.id, status: result.status, response: result.result?.response, progress: result.result?.progress });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Telephone coaching could not be prepared.';
    return json({ message }, 400);
  }
}
