# Academy Lesson 1 — assignment review checkpoint

Isolated review branch only. No production deploy, database migration, public enrollment, live payments, or purchases. The existing Academy preview database, invitation, session and test entitlement gates remain unchanged. The existing public sample worksheet is deliberately untouched; the private lesson uses State-only prompts.

## Implemented
- Three private observation entries, autosave, explicit save, reload/resume, conflict alerts and download/print.
- Server identity binds all reads and writes to the authenticated student; operator reporting excludes records. Existing entitlement check is required on every assignment action.
- Optimistic revision prevents stale-device overwrite; completion requires date/time and state in three records. No grading or emotional outcome.
- Video stays mounted when advancing the practice steps and has a mobile-friendly player. Full-media caption, chapter, timestamp-resume and device testing are pending the approved video.

## Before deployment
- Verify actual preview DB connection and role independently. Apply only the additive table block in db/academy.sql in isolated preview; grant the runtime role SELECT, INSERT, UPDATE on that table only. Verify no anonymous or operator endpoint reads records, and review confidentiality and retention before any real students.
- Run node --test tests/academy-assignment.test.mjs with PGLITE_TEST_MODULE configured, plus existing academy access/course tests. Mock unit tests are not live database verification.
- Use two fictional invited students and one operator; verify account access separation, save/reload, session expiry, interrupted save, same-account stale edits, refund/revocation, completing three entries, mobile export/print and progress. Never use actual private student text.
- Credit-based access remains a blocker: existing preview is Stripe test-mode purchase-based, not a production credit ledger. Do not activate live payments; design and verify a bounded credit entitlement path before release.
- Attach approved Lesson 1 video, captions and chapters in private preview; verify pause/resume, no duplicate charges, accessibility and mobile playback. Do not open enrollment.
