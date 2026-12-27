-- Ramadan Planner: the moon decisions for Ramadan (start, and 29 or 30 days), entered at /admin/ramadan. Without this
-- table, or a row in it, the app counts with the calculated calendar and says that the dates are expected.
--
-- NOT applied yet: needs the founder's OK. After 015. Safe to run again. To undo: drop table public.ramadan_dates;

begin;

create table if not exists public.ramadan_dates (
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  hijri_year integer not null check (hijri_year between 1400 and 1600),
  start_date date not null,
  start_confirmed boolean not null default false,
  total_days integer check (total_days in (29, 30)),
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (country_code, hijri_year),
  -- The end is only ever confirmed for a confirmed start.
  constraint ramadan_dates_end_after_start check (total_days is null or start_confirmed)
);

alter table public.ramadan_dates enable row level security;

-- Anyone may read the dates, not who entered them. No write policy or grant: only the server writes (Prisma).
drop policy if exists "Public read ramadan dates" on public.ramadan_dates;
create policy "Public read ramadan dates" on public.ramadan_dates
  for select to anon, authenticated using (true);

revoke all on public.ramadan_dates from anon, authenticated;
grant select (country_code, hijri_year, start_date, start_confirmed, total_days)
  on public.ramadan_dates to anon, authenticated;

commit;
