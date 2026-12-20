-- S.O.S. requested-email acquisition: exact approved tracking code allowlist.
create table private.sos_email_acquisition_codes_v1(
 code text primary key,
 intent text not null check(intent in ('download','civilian','superhero','team','partner')),
 source text not null,
 placement text not null
);
alter table private.sos_email_acquisition_codes_v1 enable row level security;
revoke all on private.sos_email_acquisition_codes_v1 from public,anon,authenticated;
grant select on private.sos_email_acquisition_codes_v1 to service_role;
create policy sos_acq_codes_read_v1 on private.sos_email_acquisition_codes_v1 for select to service_role using(true);
insert into private.sos_email_acquisition_codes_v1 values
('sos-email-download-instagram_bio-superheros_onstandby','download','instagram_bio','superheros_onstandby'),
('sos-email-download-instagram_bio-atlsuperheros','download','instagram_bio','atlsuperheros'),
('sos-email-download-instagram_bio-sos_atl','download','instagram_bio','sos_atl'),
('sos-email-download-instagram_story-superheros_onstandby','download','instagram_story','superheros_onstandby'),
('sos-email-download-instagram_story-atlsuperheros','download','instagram_story','atlsuperheros'),
('sos-email-download-instagram_story-sos_atl','download','instagram_story','sos_atl'),
('sos-email-download-qr-parking_flyer','download','qr','parking_flyer'),
('sos-email-download-qr-vehicle_sticker','download','qr','vehicle_sticker'),
('sos-email-download-qr-station_network','download','qr','station_network'),
('sos-email-download-qr-street_team','download','qr','street_team'),
('sos-email-download-website-main_site','download','website','main_site'),
('sos-email-civilian-instagram_bio-superheros_onstandby','civilian','instagram_bio','superheros_onstandby'),
('sos-email-civilian-instagram_bio-atlsuperheros','civilian','instagram_bio','atlsuperheros'),
('sos-email-civilian-instagram_bio-sos_atl','civilian','instagram_bio','sos_atl'),
('sos-email-civilian-instagram_story-superheros_onstandby','civilian','instagram_story','superheros_onstandby'),
('sos-email-civilian-instagram_story-atlsuperheros','civilian','instagram_story','atlsuperheros'),
('sos-email-civilian-instagram_story-sos_atl','civilian','instagram_story','sos_atl'),
('sos-email-civilian-qr-parking_flyer','civilian','qr','parking_flyer'),
('sos-email-civilian-qr-vehicle_sticker','civilian','qr','vehicle_sticker'),
('sos-email-civilian-qr-station_network','civilian','qr','station_network'),
('sos-email-civilian-qr-street_team','civilian','qr','street_team'),
('sos-email-civilian-website-main_site','civilian','website','main_site'),
('sos-email-superhero-instagram_bio-superheros_onstandby','superhero','instagram_bio','superheros_onstandby'),
('sos-email-superhero-instagram_bio-atlsuperheros','superhero','instagram_bio','atlsuperheros'),
('sos-email-superhero-instagram_bio-sos_atl','superhero','instagram_bio','sos_atl'),
('sos-email-superhero-instagram_story-superheros_onstandby','superhero','instagram_story','superheros_onstandby'),
('sos-email-superhero-instagram_story-atlsuperheros','superhero','instagram_story','atlsuperheros'),
('sos-email-superhero-instagram_story-sos_atl','superhero','instagram_story','sos_atl'),
('sos-email-superhero-qr-parking_flyer','superhero','qr','parking_flyer'),
('sos-email-superhero-qr-vehicle_sticker','superhero','qr','vehicle_sticker'),
('sos-email-superhero-qr-station_network','superhero','qr','station_network'),
('sos-email-superhero-qr-street_team','superhero','qr','street_team'),
('sos-email-superhero-website-main_site','superhero','website','main_site'),
('sos-email-team-instagram_bio-superheros_onstandby','team','instagram_bio','superheros_onstandby'),
('sos-email-team-instagram_bio-atlsuperheros','team','instagram_bio','atlsuperheros'),
('sos-email-team-instagram_bio-sos_atl','team','instagram_bio','sos_atl'),
('sos-email-team-instagram_story-superheros_onstandby','team','instagram_story','superheros_onstandby'),
('sos-email-team-instagram_story-atlsuperheros','team','instagram_story','atlsuperheros'),
('sos-email-team-instagram_story-sos_atl','team','instagram_story','sos_atl'),
('sos-email-team-qr-parking_flyer','team','qr','parking_flyer'),
('sos-email-team-qr-vehicle_sticker','team','qr','vehicle_sticker'),
('sos-email-team-qr-station_network','team','qr','station_network'),
('sos-email-team-qr-street_team','team','qr','street_team'),
('sos-email-team-website-main_site','team','website','main_site'),
('sos-email-partner-instagram_bio-superheros_onstandby','partner','instagram_bio','superheros_onstandby'),
('sos-email-partner-instagram_bio-atlsuperheros','partner','instagram_bio','atlsuperheros'),
('sos-email-partner-instagram_bio-sos_atl','partner','instagram_bio','sos_atl'),
('sos-email-partner-instagram_story-superheros_onstandby','partner','instagram_story','superheros_onstandby'),
('sos-email-partner-instagram_story-atlsuperheros','partner','instagram_story','atlsuperheros'),
('sos-email-partner-instagram_story-sos_atl','partner','instagram_story','sos_atl'),
('sos-email-partner-qr-parking_flyer','partner','qr','parking_flyer'),
('sos-email-partner-qr-vehicle_sticker','partner','qr','vehicle_sticker'),
('sos-email-partner-qr-station_network','partner','qr','station_network'),
('sos-email-partner-qr-street_team','partner','qr','street_team'),
('sos-email-partner-website-main_site','partner','website','main_site');
create table private.sos_email_acquisition_signup_v1(
 auth_user_id uuid primary key references auth.users(id) on delete cascade,
 code text not null references private.sos_email_acquisition_codes_v1(code),
 captured_at timestamptz not null
);
create index sos_acq_signup_code_idx on private.sos_email_acquisition_signup_v1(code,captured_at);
alter table private.sos_email_acquisition_signup_v1 enable row level security;
revoke all on private.sos_email_acquisition_signup_v1 from public,anon,authenticated;
grant select on private.sos_email_acquisition_signup_v1 to service_role;
create policy sos_acq_signup_read_v1 on private.sos_email_acquisition_signup_v1 for select to service_role using(true);
create function private.capture_sos_email_acquisition_signup_v1() returns trigger
language plpgsql security definer set search_path=pg_catalog,private as $$
declare c text;
begin
 c:=new.raw_user_meta_data->>'sos_social_tracking_code';
 if exists(select 1 from private.sos_email_acquisition_codes_v1 l where l.code=c) then
   insert into private.sos_email_acquisition_signup_v1(auth_user_id,code,captured_at) values(new.id,c,new.created_at) on conflict(auth_user_id) do nothing;
 end if;
 return new;
exception when others then
 raise warning 'SOS acquisition source capture failed SQLSTATE %',sqlstate;
 return new;
end $$;
revoke all on function private.capture_sos_email_acquisition_signup_v1() from public,anon,authenticated;
create trigger sos_capture_email_acquisition_source_v1 after insert on auth.users for each row
when (new.raw_user_meta_data ? 'sos_social_tracking_code') execute function private.capture_sos_email_acquisition_signup_v1();
create function private.sos_email_acquisition_signup_aggregate_v1()
returns table(intent text,source text,placement text,report_date date,confirmed_registrations bigint,active_profiles bigint,provider_applications bigint)
language sql security definer stable set search_path=pg_catalog,private,public,auth as $$
 select c.intent,c.source,c.placement,(u.created_at at time zone 'America/New_York')::date,
 count(distinct u.id) filter(where u.email_confirmed_at is not null),
 count(distinct p.id) filter(where p.status='active' and p.is_demo is not true and p.deleted_at is null and u.email_confirmed_at is not null),
 count(distinct a.id) filter(where u.email_confirmed_at is not null)
 from private.sos_email_acquisition_signup_v1 r join private.sos_email_acquisition_codes_v1 c on c.code=r.code join auth.users u on u.id=r.auth_user_id
 left join public.sos_users p on p.auth_id=u.id
 left join public.sos_hero_applications a on a.source_auth_id=u.id
 group by 1,2,3,4
$$;
revoke all on function private.sos_email_acquisition_signup_aggregate_v1() from public,anon,authenticated;
grant execute on function private.sos_email_acquisition_signup_aggregate_v1() to service_role;
create view public.v_sos_email_acquisition_signup_v1 with (security_invoker=true) as select * from private.sos_email_acquisition_signup_aggregate_v1();
revoke all on public.v_sos_email_acquisition_signup_v1 from public,anon,authenticated;
grant select on public.v_sos_email_acquisition_signup_v1 to service_role;
