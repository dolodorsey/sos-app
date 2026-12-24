# Review growth integration (December 24, 2026)

Reuses KOLLECTIVE BOH public.reputation_review_queue and the existing dashboard-boh-bridge. No new database, messaging provider, or separate customer list. S.O.S. and ATF are enabled for the private feedback intake only once websites contain the deployed route and public anon-key env var is configured. Sole Exchange is deferred. Existing held review batches remain held; no bulk sends, no selective review gating, no incentives, and no claims based on unverified feedback. Review URLs must be confirmed individually.

## Deployment requirements
- Existing Vercel projects sos-app-website and american-track-field: set NEXT_PUBLIC_KHG_BOH_REVIEW_ANON_KEY to the BOH public legacy anon JWT using an authorized project admin. Do not use a service-role key. The connector returned 403 for creating this setting; merge/deploy only after setting and preview testing.
- Existing Supabase BOH functions reputation-feedback-v1 (JWT verified), dashboard-boh-bridge (read-only allowlist for scorecard) and service-only intake RPC. SQL migration versions 20261224100552, 20261224100558, 20261224101027 are already applied.
- Site routes /review/ are private feedback forms, not public rating destinations. Keep external platform links absent until ownership and eligibility verified. No publishing until brand routes and submissions verified.
- QA: use rolled-back synthetic SQL tests; a real browser end-to-end test must be tagged QA, removed or excluded from live metrics, and must not generate a public review or send a message.
- Direct public review link acquisition: Google Business Profile owner opens Read Reviews > Get more reviews, verify public listing and eligibility, store exact link. Verify Facebook recommendations and App Store public listing separately.
- Outbound: only verified actual interactions with explicit eligible recipient channel, suppression/consent checks and provider delivery receipts. Send-enabled remains false; no new spending or automated outbound activation.
