-- APPLIED LIVE Dec 16, 2026. In-house testing promo: SOSTEST100 gives a
-- free_service credit (100% off one job). Credits are granted per account;
-- one was granted to the founder's civilian test account.
insert into public.sos_promo_codes (code, reward_kind, description, ends_at, max_redemptions, is_active)
values ('SOSTEST100','free_service','100% off — S.O.S. in-house testing only', now() + interval '90 days', 50, true)
on conflict (code) do nothing;
