-- One evaluation per coaching question instance, not per answer text.
-- Existing reviews are preserved; their unknown request identity remains null.
begin;
alter table public.conceptual_reviews
  add column request_id uuid references public.fo_requests(id);
create unique index conceptual_reviews_request_identity
  on public.conceptual_reviews(user_id, request_id)
  where request_id is not null;

-- Apply the same atomic consent, schedule and frequency checks to scheduled coaching.
create or replace function public.claim_fo_request(owner uuid, request_id uuid) returns setof public.fo_requests
language plpgsql security definer set search_path='' as $$
declare item public.fo_requests; doc public.study_documents; prefs public.accountability_preferences; local_hour integer; recent_count integer;
begin
 select * into item from public.fo_requests where user_id=owner and id=request_id for update;
 if not found or item.status <> 'queued' then return; end if;
 if item.kind='missed' or (item.kind='coaching' and item.source_revision is not null) then
  select * into doc from public.study_documents where user_id=owner for share;
  select * into prefs from public.accountability_preferences where user_id=owner for share;
  if doc.user_id is null or prefs.user_id is null or not prefs.enabled or prefs.consent_at is null or item.source_revision is distinct from doc.revision then
   update public.fo_requests set status='cancelled',updated_at=now() where id=request_id;
   return;
  end if;
  local_hour := extract(hour from now() at time zone prefs.timezone);
  if prefs.quiet_start=prefs.quiet_end or
    (prefs.quiet_start<prefs.quiet_end and local_hour>=prefs.quiet_start and local_hour<prefs.quiet_end) or
    (prefs.quiet_start>prefs.quiet_end and (local_hour>=prefs.quiet_start or local_hour<prefs.quiet_end)) then
   update public.fo_requests set status='cancelled',updated_at=now() where id=request_id;
   return;
  end if;
  if not exists(select 1 from jsonb_array_elements(doc.data->'sessions') s where s->>'id'=item.session_id and s->>'status'='scheduled' and (s->>'end')::timestamptz<=now()-interval '15 minutes' and (s->>'end')::timestamptz>now()-interval '24 hours') then
   update public.fo_requests set status='cancelled',updated_at=now() where id=request_id;
   return;
  end if;
  select count(*) into recent_count from public.fo_requests where user_id=owner and id<>request_id and created_at>now()-interval '24 hours' and status<>'cancelled';
  if recent_count>=prefs.daily_limit then
   update public.fo_requests set status='cancelled',updated_at=now() where id=request_id;
   return;
  end if;
 end if;
 return query update public.fo_requests set status='sending',updated_at=now() where id=request_id and user_id=owner and status='queued' returning *;
end $$;
commit;
