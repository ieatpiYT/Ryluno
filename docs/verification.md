# Verification and release gate

## Editorial redesign release — December 6, 2026 (Toronto)

- Commit `f259ba0` was fast-forwarded into `main` and pushed to `origin/main`. GitHub Actions run `47618692568` completed successfully.
- At `https://ryluno.vercel.app`, the new “Ryluno — Practice with perspective” landing and sign-in screen were served after the push. The public landing and device-only Today, Practice, Progress, and Settings views showed no horizontal overflow at 390px and 1440px. The sign-in screen fit at 390px.
- On the local production build, a synthetic device-only practice attempt saved, appeared in Progress as one attempt, 25 minutes, and a 100% independent solve rate, and remained in Today after reload. The deployed device-only onboarding and navigation opened successfully.
- Production unauthenticated `GET /api/workspace` returned 401; `GET /api/companion/status` returned 400. These are boundary checks, not authenticated workflow verification.
- Automated checks: 45 tests passed; TypeScript and production build passed; ESLint had zero errors and one existing hook-dependency warning in `src/components/companion.tsx`. A worktree-aware tracked-file scan found no sensitive paths or recognized credential formats. The repository's fallback secret-scan script itself expects `.git/index` to be a directory and cannot run unchanged in this worktree.
- Hosted account sign-in, Supabase save/reload, and read-only Fo connection status remain pending an authenticated browser session. No real Fo request, OAuth callback, voice session, or scheduler action was triggered by this release check. Existing unverified Fo gates below remain unchanged.

## Current release — November 30, 2026 (Toronto)

- Browser voice: LIVE VERIFIED by the owner, who confirmed Fo heard their speech and responded verbally through the genuine Wajo browser call opened from Ryluno at `http://localhost:3000`. Do not repeat this test.
- This confirms browser two-way audio only, not outbound telephone access, transcript retrieval, production HTTPS OAuth, external notifications, or browser-closed automation.
- Adaptive answer evaluation, hosted scheduler execution, and production deployment remain release gates. Keep `FO_AUTOMATION_VERIFIED=false` and `FO_HTTPS_CALLBACK_VERIFIED=false` until their respective live checks pass.
- Read-only hosted REST checks returned 200 for the conceptual review table and all four migration 005 coaching columns. This checks schema visibility, not every deployed policy/function definition.
- Prepared (not sent) a Binary Search coaching question through Today's real UI at localhost. The question uses the previously entered test practice record; it is not evidence of the owner's actual weakness. Confirmation controls are now reachable from Today.
- Added migration 006 for per-request evaluation uniqueness and atomic scheduled-coaching consent checks. It passed embedded PostgreSQL tests but is not applied to hosted Supabase yet.
- Automated suite: 44 passed; TypeScript and webpack production build passed. ESLint: zero errors, one existing hook-dependency warning. Live evaluation and hosted scheduling have not passed.

## Authorized telephone reminder — November 25, 2026 (Toronto)

- At 7:31pm EST, submitted the owner's separately approved telephone-only request once through Wajo's browser UI. Before sending, On radar contained only the original four unrelated schedules.
- Fo explicitly confirmed a real outbound telephone call to the profile phone for 8:00pm EST (`2026-11-26T01:00:00Z`), one attempt, no retry, recurrence, voicemail or external follow-up. Schedule ID: `agent-action-e7aad1aa-bd45-4a43-baec-252de55bd3f2-e0655ec2-02d1-43d9-a643-94d9549a499f`.
- On radar then showed exactly one new item, “One reminder call: 25-min technical interview practice session,” at 8pm. Its menu offers Pause and Delete. No duplicate was created; no pause/delete was invoked for this authorized call.
- Scheduling is confirmed by Fo and the active schedule UI; actual telephone delivery remains pending. This is native Wajo scheduling, not Ryluno's Supabase missed-session worker or proof of telephone controls via its `/fo` integration.
- Owner will deploy through their own Vercel browser. Production URL, HTTPS OAuth and hosted end-to-end verification remain pending.

## Launch sprint — 2026-11-25

Authenticated follow-up:
- Saved a clearly labelled temporary practice entry through the UI, reloaded, and retrieved revision 1 with its attempt from the authenticated workspace endpoint. Removed only that test entry using the current revision; cleanup returned 200.
- A save claiming a different account ID returned 409.
- Created a temporary second hosted Supabase account without sending email. Its authenticated client could not read the existing account's study document, Fo connection or request history; it could save and read only its own workspace. Browser-role execution of `disconnect_fo` was denied. Deleted the temporary account successfully afterward.
- The real user's persisted Fo connection successfully performed authenticated tool discovery. `start_fo_call` accepts an empty object and returns `joinUrl` and `expiresAt`; its description specifies a single-use browser link expiring after ten minutes, without a telephone number.
- Existing user-created voice requests are recorded as complete; actual audio has not been observed. One text-only check-in was prepared for explicit approval, not sent by the agent.
- Subsequent authenticated history inspection confirmed that the exact approved check-in had already been sent through Ryluno and received a real Fo response suggesting one 25-minute session at 8pm. A user reply of `ok` also received a completed response. The agent did not duplicate either message. The workspace still had zero scheduled sessions and automation was disabled; conversational agreement is not evidence of a scheduled reminder.
- Prepared a separate, unsent capability-only question about telephone ownership, account permission, cancellation, quiet hours and frequency limits. It explicitly forbids calls and scheduling. Awaiting approval and actual voice-audio confirmation.
- Owner subsequently confirmed two-way browser voice audio and approved the capability question. That question was sent once and asynchronously polled to `complete`. Fo said its own calling tool supports one-time profile-phone reminders and conversational cancellation, but explicitly could not verify an interface named `ask_fo`. Its stated ownership policy accepts profile information or the user's words; its quiet-hour/frequency description supplied no exact limits. This conversational response does not establish machine-verifiable ownership, cancellation or bounded telephone execution for Ryluno. No telephone reminder was created.
- Read-only inspection of the signed-in Wajo General settings confirmed an attached profile phone, OG Fo plan and America/Toronto timezone. The phone was redacted from reported output. Cancellation has not been exercised, and Ryluno's text-only dispatch intentionally prohibits telephone actions. Native Wajo testing would not by itself verify Ryluno telephone automation.
- Owner authorized a November 25, 8pm America/Toronto cancellation rehearsal. At approximately 6:55pm, Wajo created schedule `agent-action-33e14145-6eaf-4b2e-a3f8-a2087ad2a881-e0655ec2-02d1-43d9-a643-94d9549a499f`, but described it as a text reminder despite the telephone request. Immediately requested cancellation. Fo confirmed it cancelled and would not fire; the On radar list returned to the original four unrelated items with no rehearsal. This verifies native schedule cancellation, not telephone scheduling. Prepared a corrected telephone-only draft for separate approval; it has not been submitted. Vercel is open at login, awaiting the owner.

- Account header uses the existing panel, foreground and border theme variables. Browser computed styles confirmed a dark background and light text.
- All 40 automated tests, TypeScript, ESLint and production build passed.
- Required local environment fields are populated; HTTPS callback and automation flags remain false. Values were not logged.
- Unauthenticated workspace and cron requests returned 401; companion status rejected unauthenticated access (400). The available browser is at sign-in, so hosted persistence, cross-account isolation and per-user Fo authorization remain pending authenticated browser access.
- No external message, call, push or deployment was performed. Live text/reply, browser voice, telephone eligibility and browser-closed scheduling remain unverified.

## Resumed OAuth and cancellation verification — 2026-11-24

- OAuth discovery state is now serialized and restored with the per-user provider snapshot. The mocked HTTPS callback succeeds after constructing a fresh provider from that snapshot.
- Migration 004 makes disabling accountability and disconnecting Fo transactional, cancels queued requests, and restricts browser database privileges. Embedded PostgreSQL regression checks cover rollback, isolation and preservation of already-dispatched requests.
- Focused regression tests: 8 passed. Final full suite: 40 passed. TypeScript, ESLint and production build passed.
- These are local checks using mocked OAuth and embedded PostgreSQL, not live Wajo or hosted Supabase verification. No messages, calls, push or deployment were performed.

## Automated checks

Run `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and `node scripts/check-tracked-secrets.mjs`.

Tests include planner/review behavior, mocked Fo OAuth/text replies, encrypted credential integrity, missed-session eligibility and quiet hours, and actual PostgreSQL SQL execution in PGlite with synthetic identities. PGlite verifies migration syntax, RLS, optimistic saves, import duplicate prevention, OAuth state consumption and request reservations. It is not hosted Supabase Auth or a live multi-instance load test.

## Live checks (not completed by automated tests)

- [ ] In the configured deployment, create account A, confirm email and sign in. Reload and restart the browser; verify the session and study data persist.
- [ ] Import existing browser data once with consent. Try importing again; ensure no duplicated attempts. Preserve the original browser copy.
- [ ] Log practice, check review recommendations, edit availability, create sessions and explicitly confirm rescheduling.
- [ ] In a second browser profile create account B. Verify B cannot see A's problems, attempts, preferences, Fo requests or connection. Attempt a save after switching accounts in another tab; it must be rejected.
- [ ] Edit the same account in two tabs. The stale revision must fail without overwriting newer data; export unsaved work before reload.
- [ ] Connect different Fo accounts for A and B. Verify HTTPS callback success, state replay rejection, correct identity, and persistence after a new server deployment. Reconnect if refresh is unsupported/revoked; never substitute another user's connection.
- [ ] Review the exact demo message and obtain explicit approval. Send once, retrieve a real reply, and verify it in the user's Fo conversation. If Fo asks a question, separately preview/confirm the answer. A tool's `working` status is not delivered/completed evidence.
- [ ] Discover the authenticated browser voice schema, create a link once, and open it. Confirm actual browser audio. Do not label it an outbound telephone call.
- [ ] Enable the scheduler only for a consenting test account. Create a real study session ending at least 15 minutes ago (or wait through the grace period), do not record practice, close all app tabs and wait for Cron. Verify a real Fo message and durable result. `net._http_response` and the Fo request history must both agree.
- [ ] Trigger the cron endpoint twice for the same missed session; verify one reservation and at most one Fo request. Simulate failure after dispatch; confirm `sending`/`unknown` is not retried.
- [ ] Repeat with quiet hours active; no message should be sent. Test a delayed run with a session older than 24 hours; it must be skipped. Test a second eligible session inside the frequency cap; no extra dispatch.
- [ ] Disable accountability before a pending action. Verify cancellation and no later dispatch. Disconnect Fo and confirm study tracking still works.
- [ ] Test mobile width, keyboard navigation, error messages and export recovery.
- [ ] Review Git diff and secret scan, obtain approval, push, obtain deployment approval, then verify the deployed URL.

Outbound phone testing is blocked until machine-verifiable recipient ownership, explicit call consent, quiet hours, cancellation and bounded frequency are implemented and verified. Only the owner's verified phone may be used for a future approved call test.

Record date, environment, actual result and evidence location for each live check; never include tokens or private call links. Failed or untested checks remain unchecked.

## Local run on 2026-11-24

- 37 automated tests passed, including all three migrations in embedded PostgreSQL.
- TypeScript and ESLint passed; the Next.js production build passed after fixing the cache-components route configuration and clearing a cached sandbox compilation error.
- Production dependency audit: zero known vulnerabilities at the time of the run. This excludes development-only dependencies.
- In an isolated browser context, recorded a practice attempt, reloaded and confirmed it persisted. At 390px width, no horizontal overflow was detected. This exercised device-only storage, not Supabase.
- Unauthenticated workspace and scheduler requests were rejected. The unconfigured companion route also rejected access.
- The Git index scan found no tracked environment files/private journal or recognized credential formats. Full Git status/diff remain blocked by missing macOS Command Line Tools.
- No real Fo message/call, hosted Supabase login, HTTPS callback, hosted scheduler execution, Git push or public deployment was performed.
