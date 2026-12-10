-- 09/12/2026 (Peter): aanmelden in de auto/tablet met een persoonlijke link + pincode (plan B,
-- zie claude/pincode-login-auto-plan.md). Beheer per persoon op de Beheer-pagina.
-- Tabellen zijn dicht (RLS aan, geen policies): enkel de security-definer-functies hieronder en de
-- Edge Function pin-login (service role) komen eraan.

create table if not exists public.auto_toegang (
  email            text primary key,          -- altijd in kleine letters
  token            text not null unique,      -- persoonlijke link (?token=...)
  pin_hash         text not null,             -- bcrypt (extensions.crypt), nooit de code zelf
  actief           boolean not null default true,
  mislukt          integer not null default 0,
  vergrendeld_tot  timestamptz,
  aangemaakt_op    timestamptz not null default now(),
  aangemaakt_door  text,
  laatst_gebruikt  timestamptz
);
alter table public.auto_toegang enable row level security;

create table if not exists public.auto_logboek (
  id         bigserial primary key,
  tijd       timestamptz not null default now(),
  email      text,
  ip         text,
  toestel    text,
  resultaat  text not null
);
alter table public.auto_logboek enable row level security;
create index if not exists auto_logboek_ip_tijd on public.auto_logboek (ip, tijd);

-- Beheerder = peter@casentis.be of iemand met het vinkje Beheerder in bedrijf.team_leden/bureau,
-- aangemeld via Microsoft (een sessie uit de pincode-aanmelding telt NIET: amr = otp/magiclink).
create or replace function public.auto_is_beheerder()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'email', '') <> ''
    and not exists (select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a
                    where a ->> 'method' in ('otp', 'magiclink', 'email'))
    and (lower(auth.jwt() ->> 'email') = 'peter@casentis.be'
         or exists (select 1 from public.bedrijf b,
                      jsonb_array_elements(coalesce(b.team_leden, '[]'::jsonb) || coalesce(b.bureau, '[]'::jsonb)) x
                    where lower(x ->> 'email') = lower(auth.jwt() ->> 'email')
                      and coalesce((x ->> 'beheerder')::boolean, false)));
$$;

create or replace function public.auto_beheer_lijst()
returns table (email text, token text, actief boolean, aangemaakt_op timestamptz, laatst_gebruikt timestamptz, vergrendeld_tot timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.auto_is_beheerder() then raise exception 'Enkel beheerders'; end if;
  return query select a.email, a.token, a.actief, a.aangemaakt_op, a.laatst_gebruikt, a.vergrendeld_tot
               from public.auto_toegang a order by a.email;
end $$;

-- Pincode instellen of wijzigen (6 cijfers). De link (token) blijft bestaan, tenzij p_nieuwe_link.
create or replace function public.auto_beheer_zet(p_email text, p_pin text, p_nieuwe_link boolean default false)
returns text language plpgsql volatile security definer set search_path = public, extensions as $$
declare e text := lower(trim(coalesce(p_email, ''))); t text;
begin
  if not public.auto_is_beheerder() then raise exception 'Enkel beheerders'; end if;
  if e = '' or not exists (select 1 from public.bedrijf b,
        jsonb_array_elements(coalesce(b.team_leden, '[]'::jsonb) || coalesce(b.bureau, '[]'::jsonb)) x
        where lower(x ->> 'email') = e) then
    raise exception 'Onbekend e-mailadres: enkel personen uit Team leden/Bureau';
  end if;
  if p_pin is not null and p_pin !~ '^[0-9]{6}$' then raise exception 'De pincode moet uit 6 cijfers bestaan'; end if;
  if p_pin is null and not exists (select 1 from public.auto_toegang where email = e) then
    raise exception 'Stel eerst een pincode in';
  end if;
  insert into public.auto_toegang as a (email, token, pin_hash, aangemaakt_door)
  values (e, encode(gen_random_bytes(24), 'hex'), crypt(coalesce(p_pin, '000000'), gen_salt('bf', 10)), lower(auth.jwt() ->> 'email'))
  on conflict (email) do update set
    pin_hash = case when p_pin is null then a.pin_hash else excluded.pin_hash end,
    token = case when p_nieuwe_link then excluded.token else a.token end,
    actief = true, mislukt = 0, vergrendeld_tot = null,
    aangemaakt_op = now(), aangemaakt_door = excluded.aangemaakt_door
  returning a.token into t;
  return t;
end $$;

create or replace function public.auto_beheer_actief(p_email text, p_actief boolean)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.auto_is_beheerder() then raise exception 'Enkel beheerders'; end if;
  update public.auto_toegang set actief = p_actief, mislukt = 0, vergrendeld_tot = null where email = lower(trim(p_email));
end $$;

create or replace function public.auto_beheer_verwijder(p_email text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.auto_is_beheerder() then raise exception 'Enkel beheerders'; end if;
  delete from public.auto_toegang where email = lower(trim(p_email));
end $$;

create or replace function public.auto_logboek_lijst(p_aantal integer default 50)
returns setof public.auto_logboek language plpgsql stable security definer set search_path = public as $$
begin
  if not public.auto_is_beheerder() then raise exception 'Enkel beheerders'; end if;
  return query select * from public.auto_logboek order by tijd desc limit least(greatest(coalesce(p_aantal, 50), 1), 500);
end $$;

-- Enkel voor de Edge Function (service role): link + pincode nakijken, vergrendelen, loggen.
-- Geeft het e-mailadres terug bij succes, anders null (nooit de reden).
create or replace function public.auto_pin_check(p_token text, p_pin text, p_ip text, p_toestel text)
returns text language plpgsql volatile security definer set search_path = public, extensions as $$
declare r public.auto_toegang%rowtype; fouten int;
begin
  select count(*) into fouten from public.auto_logboek
   where ip = p_ip and tijd > now() - interval '1 hour' and resultaat <> 'ok';
  if fouten >= 20 then
    insert into public.auto_logboek (ip, toestel, resultaat) values (p_ip, left(p_toestel, 200), 'ip geblokkeerd');
    return null;
  end if;
  select * into r from public.auto_toegang where token = coalesce(p_token, '') for update;
  if not found then
    insert into public.auto_logboek (ip, toestel, resultaat) values (p_ip, left(p_toestel, 200), 'onbekende link');
    return null;
  end if;
  if not r.actief then
    insert into public.auto_logboek (email, ip, toestel, resultaat) values (r.email, p_ip, left(p_toestel, 200), 'uitgeschakeld');
    return null;
  end if;
  if r.vergrendeld_tot is not null and r.vergrendeld_tot > now() then
    insert into public.auto_logboek (email, ip, toestel, resultaat) values (r.email, p_ip, left(p_toestel, 200), 'vergrendeld');
    return null;
  end if;
  if coalesce(p_pin, '') ~ '^[0-9]{6}$' and crypt(p_pin, r.pin_hash) = r.pin_hash then
    update public.auto_toegang set mislukt = 0, vergrendeld_tot = null, laatst_gebruikt = now() where email = r.email;
    insert into public.auto_logboek (email, ip, toestel, resultaat) values (r.email, p_ip, left(p_toestel, 200), 'ok');
    return r.email;
  end if;
  update public.auto_toegang set
    mislukt = case when r.mislukt + 1 >= 5 then 0 else r.mislukt + 1 end,
    vergrendeld_tot = case when r.mislukt + 1 >= 5 then now() + interval '15 minutes' else null end
  where email = r.email;
  insert into public.auto_logboek (email, ip, toestel, resultaat)
  values (r.email, p_ip, left(p_toestel, 200), case when r.mislukt + 1 >= 5 then 'foute code (15 min vergrendeld)' else 'foute code' end);
  return null;
end $$;

revoke all on function public.auto_is_beheerder() from public, anon;
revoke all on function public.auto_beheer_lijst() from public, anon;
revoke all on function public.auto_beheer_zet(text, text, boolean) from public, anon;
revoke all on function public.auto_beheer_actief(text, boolean) from public, anon;
revoke all on function public.auto_beheer_verwijder(text) from public, anon;
revoke all on function public.auto_logboek_lijst(integer) from public, anon;
revoke all on function public.auto_pin_check(text, text, text, text) from public, anon, authenticated;
grant execute on function public.auto_is_beheerder() to authenticated;
grant execute on function public.auto_beheer_lijst() to authenticated;
grant execute on function public.auto_beheer_zet(text, text, boolean) to authenticated;
grant execute on function public.auto_beheer_actief(text, boolean) to authenticated;
grant execute on function public.auto_beheer_verwijder(text) to authenticated;
grant execute on function public.auto_logboek_lijst(integer) to authenticated;
grant execute on function public.auto_pin_check(text, text, text, text) to service_role;
