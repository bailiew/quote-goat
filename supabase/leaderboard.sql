-- Quote Goat leaderboard. Everything here starts with goat_ because the project is shared with another game.
-- The browser can't read or write these tables. It can only call the functions granted at the bottom.
create table public.goat_players (
  id uuid primary key default gen_random_uuid(), secret_hash bytea not null unique, name text not null, created_at timestamptz not null default now());
create table public.goat_groups (
  code text primary key, name text not null, created_by uuid references public.goat_players on delete set null, created_at timestamptz not null default now());
create table public.goat_members (
  code text references public.goat_groups on delete cascade, player_id uuid references public.goat_players on delete cascade,
  joined_at timestamptz not null default now(), primary key (code, player_id));
create table public.goat_scores (
  player_id uuid references public.goat_players on delete cascade, day date, points int not null check (points between 0 and 1080),
  created_at timestamptz not null default now(), primary key (player_id, day));
-- Blocked words. word: only as a whole word. inside: anywhere in a word. across: even when split by spaces.
create table public.goat_words (word text primary key check (word ~ '^[a-z]+$'), kind text not null default 'word' check (kind in ('word', 'inside', 'across')));
create index on public.goat_members (player_id);
create index on public.goat_groups (created_by);

alter table public.goat_players enable row level security;
alter table public.goat_groups enable row level security;
alter table public.goat_members enable row level security;
alter table public.goat_scores enable row level security;
alter table public.goat_words enable row level security;
revoke all on public.goat_players, public.goat_groups, public.goat_members, public.goat_scores, public.goat_words from anon, authenticated;

-- True if a name holds a blocked word, allowing for capitals, accents, repeated letters, spacing and digits used as letters.
create function public.goat_rude(p text) returns boolean language sql stable set search_path = '' as $$
  with plain as (
    select translate(regexp_replace(normalize(p, NFKD), '[̀-ͯ''’]', '', 'g'), 'øØłŁı', 'oOlLi') t
  ), cased as (
    select lower(t) t from plain union select lower(regexp_replace(t, '([a-z])([A-Z])', '\1 \2', 'g')) from plain
  ), spaced as (
    select btrim(regexp_replace(regexp_replace(t, '!+(?=[a-z])', 'i', 'g'), '[^a-z0-9]+', ' ', 'g')) t from cased
  ), joined as (   -- "f o o" becomes "foo"
    select t from spaced union select regexp_replace(t, '(?<=\m[a-z0-9]) (?=[a-z0-9]\M)', '', 'g') from spaced
  ), pieces as (
    select x, false whole from joined, regexp_split_to_table(t, ' ') x
    union select btrim(x, '0123456789'), false from joined, regexp_split_to_table(t, ' ') x
    union select replace(t, ' ', ''), true from spaced
  ), words as (
    select translate(x, '01345789', 'oieastbg') x, whole from pieces where x ~ '[a-z]'
    union select translate(x, '01345789', 'oleastbg'), whole from pieces where x ~ '[a-z]'
  )
  select exists (
    select 1 from words w, (select kind, regexp_replace(word, '(.)', '\1+', 'g') re from public.goat_words) b
    where w.x ~ ('^' || b.re || '$') or (b.kind = 'across' and w.x ~ b.re) or (b.kind = 'inside' and not w.whole and w.x ~ b.re))
$$;

create function public.goat_tidy(p text, p_max int, p_what text) returns text language plpgsql stable set search_path = '' as $$
declare n text := btrim(regexp_replace(normalize(coalesce(left(p, 200), ''), NFC), '\s+', ' ', 'g'));
begin
  if length(n) < 2 or length(n) > p_max or n !~ '[A-Za-z0-9À-ÖØ-öø-ſ]' or n !~ '^[A-Za-z0-9À-ÖØ-öø-ſ .,''’!&_-]+$' then raise exception 'bad_%', p_what; end if;
  if public.goat_rude(n) then raise exception 'rude_%', p_what; end if;
  return n;
end $$;

create function public.goat_id(p_secret text) returns uuid language plpgsql stable set search_path = '' as $$
begin
  if p_secret is null or length(p_secret) not between 30 and 100 then raise exception 'bad_player'; end if;
  return (select id from public.goat_players where secret_hash = sha256(convert_to(p_secret, 'UTF8')));
end $$;

create function public.goat_name(p_secret text, p_name text) returns text language plpgsql security definer set search_path = '' as $$
declare n text := public.goat_tidy(p_name, 16, 'name');
begin
  perform public.goat_id(p_secret);
  insert into public.goat_players (secret_hash, name) values (sha256(convert_to(p_secret, 'UTF8')), n)
  on conflict (secret_hash) do update set name = excluded.name;
  return n;
end $$;

create function public.goat_me(p_secret text) returns json language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.goat_id(p_secret);
begin
  return json_build_object('name', (select name from public.goat_players where id = me), 'groups', coalesce((
    select json_agg(json_build_object('code', g.code, 'name', g.name) order by m.joined_at)
    from public.goat_members m join public.goat_groups g using (code) where m.player_id = me), '[]'::json));
end $$;

create function public.goat_join(p_secret text, p_name text, p_code text) returns text language plpgsql security definer set search_path = '' as $$
declare me uuid; c text := upper(regexp_replace(coalesce(left(p_code, 50), ''), '[^A-Za-z0-9]', '', 'g'));
begin
  perform 1 from public.goat_groups where code = c for update;
  if not found then raise exception 'no_group'; end if;
  perform public.goat_name(p_secret, p_name); me := public.goat_id(p_secret);
  if exists (select 1 from public.goat_members where code = c and player_id = me) then return c; end if;
  if (select count(*) from public.goat_members where code = c) >= 200 then raise exception 'full'; end if;
  if (select count(*) from public.goat_members where player_id = me) >= 20 then raise exception 'too_many'; end if;
  insert into public.goat_members (code, player_id) values (c, me);
  return c;
end $$;

create function public.goat_create(p_secret text, p_name text, p_group text) returns text language plpgsql security definer set search_path = '' as $$
declare me uuid; g text := public.goat_tidy(p_group, 24, 'group'); c text; abc text := 'BCDFGHJKMNPQRSTVWXYZ23456789';   -- no vowels, so codes can't spell words
begin
  perform public.goat_name(p_secret, p_name); me := public.goat_id(p_secret);
  if (select count(*) from public.goat_members where player_id = me) >= 20 or (select count(*) from public.goat_groups where created_by = me) >= 20 then raise exception 'too_many'; end if;
  loop
    select string_agg(substr(abc, 1 + floor(random() * 28)::int, 1), '') into c from generate_series(1, 6);
    insert into public.goat_groups (code, name, created_by) values (c, g, me) on conflict do nothing;
    exit when found;
  end loop;
  insert into public.goat_members (code, player_id) values (c, me);
  return c;
end $$;

create function public.goat_leave(p_secret text, p_code text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.goat_groups where code = p_code for update;
  delete from public.goat_members where code = p_code and player_id = public.goat_id(p_secret);
  if found then delete from public.goat_groups g where g.code = p_code and not exists (select 1 from public.goat_members m where m.code = g.code); end if;
end $$;

-- One score per player per day, and the first one counts. p_gains is the points for each of the six quotes.
create function public.goat_submit(p_secret text, p_day date, p_gains int[]) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.goat_id(p_secret);
begin
  if me is null then raise exception 'bad_player'; end if;
  if p_day is null or p_day not between current_date - 8 and current_date + 1 then raise exception 'bad_day'; end if;
  if coalesce(array_length(p_gains, 1), 0) <> 6 or array_ndims(p_gains) <> 1 or array_position(p_gains, null) is not null
     or not p_gains <@ array[0, 40, 60, 80, 100, 120, 140, 180] then raise exception 'bad_score'; end if;
  insert into public.goat_scores (player_id, day, points) values (me, p_day, (select sum(x) from unnest(p_gains) x)) on conflict do nothing;
end $$;

create function public.goat_board(p_secret text, p_code text, p_day date) returns json language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.goat_id(p_secret);
begin
  if not exists (select 1 from public.goat_members where code = p_code and player_id = me) then raise exception 'not_member'; end if;
  return (select json_agg(json_build_object('name', p.name, 'me', p.id = me, 'today', t.points, 'total', coalesce(s.total, 0), 'days', coalesce(s.days, 0)))
    from public.goat_members m join public.goat_players p on p.id = m.player_id
    left join public.goat_scores t on t.player_id = p.id and t.day = p_day
    left join lateral (select sum(points)::int total, count(*)::int days from public.goat_scores where player_id = p.id) s on true
    where m.code = p_code);
end $$;

revoke execute on function public.goat_rude(text), public.goat_tidy(text, int, text), public.goat_id(text), public.goat_name(text, text), public.goat_me(text),
  public.goat_join(text, text, text), public.goat_create(text, text, text), public.goat_leave(text, text), public.goat_submit(text, date, int[]), public.goat_board(text, text, date) from public, anon, authenticated;
grant execute on function public.goat_name(text, text), public.goat_me(text), public.goat_join(text, text, text), public.goat_create(text, text, text),
  public.goat_leave(text, text), public.goat_submit(text, date, int[]), public.goat_board(text, text, date) to anon;
