# Ryluno

**Adaptive technical interview coaching, powered by Fo.**

Ryluno tracks your coding practice, works out which topics you're weakest on, and has Fo quiz you on them. Your answers are graded against a rubric and fed back into your review schedule, so every session goes after what you actually struggle with.

Built with Next.js App Router, TypeScript, Supabase and Fo's MCP integration.

---

## How it works

```mermaid
flowchart LR
    U([You]) -->|log practice| T[Today / Practice]
    T --> D[(Study document<br/>problems · attempts · sessions)]
    D --> R{{Adaptive review<br/>engine}}
    R -->|weakest / overdue topic| C[Coaching selector<br/>curated question + rubric]
    C -->|Practice with Fo<br/>or scheduler| F[[Fo via MCP]]
    F -->|question| U
    U -->|answer| F
    F -->|reply| E[Rubric evaluator]
    E --> CR[(Conceptual reviews)]
    CR -->|next review: 1 day if missed, 7 if passed| R
```

## Implemented

**Study core**
- Practice history, confidence-based reviews, timezone-aware study planning and confirmed rescheduling.
- Device-only mode with validated JSON backup and import.
- Optional Supabase email/password accounts. One versioned document stores problems, attempts, sessions, availability, preferences and computed review data atomically. RLS-protected views expose each record type.
- One-time browser-data import into an empty account; optimistic revision checks prevent conflicting saves.

**Adaptive Coaching**
- **Practice with Fo** on Today picks a question from your most overdue or weakest topic. No prompt writing needed.
- Curated conceptual questions with rubrics (two pointers, hash maps, recursion), plus a generated fallback for any other topic.
- Your Fo reply is scored 0–3 with rubric keyword matching and saved as a conceptual review, with its own re-review date.
- The background scheduler can send coaching questions through the same opt-in, quiet-hours and duplicate-protected pipeline as check-ins.

**Fo integration**
- Per-user Fo OAuth with PKCE, browser-bound single-use state, encrypted server-side credentials and durable action reservations.
- Text requests with preview and confirmation, asynchronous reply retrieval, and a labelled demo missed-session check-in.
- Browser voice sessions, guarded by authenticated tool discovery and safe-link validation.
- A Supabase Cron endpoint for missed-session check-ins and coaching, with quiet hours, cancellation, a rolling frequency cap and duplicate suppression. **Disabled by default.**

## The coaching loop

```mermaid
sequenceDiagram
    autonumber
    actor U as You
    participant App as Ryluno
    participant DB as Supabase
    participant Fo as Fo (MCP)

    U->>App: Practice with Fo
    App->>DB: Read study document
    App->>App: Pick weakest topic, load question + rubric
    App->>U: Preview the request
    U->>App: Confirm
    App->>DB: Reserve request (dedupe key)
    App->>Fo: ask_fo(question)
    Fo-->>U: Asks the question
    U->>App: Reply with answer
    App->>Fo: Send answer in the same conversation
    App->>App: Score answer against rubric (0–3)
    App->>DB: Save conceptual review + next due date
    App->>Fo: get_fo_reply (poll)
    Fo-->>App: Feedback
    App-->>U: Show score and feedback
```

## Request lifecycle

Every Fo action is reserved in the database before it's sent, so a retry or a double click can never send twice.

```mermaid
stateDiagram-v2
    [*] --> queued
    queued --> sending: atomic claim
    queued --> cancelled: opt-out / quiet hours / cap / stale
    sending --> working: delivered to Fo
    sending --> unknown: delivery uncertain (never auto-retried)
    working --> approval_required: Fo asks a question
    working --> complete
    working --> failed
    approval_required --> answered: user replies
    complete --> answered: coaching answer recorded
    answered --> [*]
    complete --> [*]
    failed --> [*]
    cancelled --> [*]
    unknown --> [*]
```

## Data model

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    AUTH_USERS ||--|| STUDY_DOCUMENTS : owns
    AUTH_USERS ||--|| ACCOUNTABILITY_PREFERENCES : sets
    AUTH_USERS ||--o| FO_CONNECTIONS : "encrypted OAuth"
    AUTH_USERS ||--o{ FO_OAUTH_FLOWS : "single-use state"
    AUTH_USERS ||--o{ FO_REQUESTS : sends
    AUTH_USERS ||--o{ CONCEPTUAL_REVIEWS : earns

    STUDY_DOCUMENTS {
        jsonb data "problems, attempts, sessions, availability"
        int revision "optimistic concurrency"
    }
    FO_REQUESTS {
        text kind "text | voice | demo | missed | coaching"
        text status
        text dedupe_key "unique per user"
        text coaching_topic
        jsonb coaching_rubric
    }
    CONCEPTUAL_REVIEWS {
        text topic
        int score "0-3"
        bool passed
        text source "fo-text | browser-voice"
        timestamptz due_at
    }
```

## Verification boundary

This repository is **not yet shipped**. Live local testing verified hosted Supabase persistence and second-account isolation, persisted per-user Fo authorization, and real Fo text replies. The owner confirmed two-way browser voice audio. Production HTTPS OAuth, browser-closed scheduling and the end-to-end coaching loop on a deployed URL are still unverified.

**Phone coaching is not enabled.** Fo can schedule a reminder call to its owner through Wajo's own interface, and Fo saves transcripts and recordings after calls. This integration has no verified way to start those calls programmatically, confirm who owns the phone number, cancel a call, or retrieve the transcript. Ryluno keeps phone coaching off until Wajo confirms a supported contract. Browser voice is a separate capability, and Fo suggestions never change Ryluno commitments automatically.

## Run locally

```sh
npm install
npm run dev -- --hostname localhost --port 3000
```

Without Supabase environment variables, the device-only workflow still works. To use accounts, copy `.env.example` to an ignored `.env.local` and follow [deployment setup](docs/deployment.md). Apply migrations `001` through `005` in order. Never commit credentials.

```sh
npm test
npx tsc --noEmit
npm run lint
npm run build
node scripts/check-tracked-secrets.mjs
```

PostgreSQL tests use PGlite and synthetic users; Fo tests use mocked network responses. Record live verification separately.

## Docs

- [Setup and deployment](docs/deployment.md)
- [Fo capabilities and security](docs/fo-integration.md)
- [Demo script](docs/demo.md)
- [Verification checklist](docs/verification.md)
