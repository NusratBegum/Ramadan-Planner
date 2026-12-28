-- Push reminders: the delivery log points at user_profiles instead of auth.users. Clerk users are never in auth.users,
-- so with the old key every log insert fails and the push is not sent.
--
-- NOT applied yet: needs the founder's OK. Safe to run again. It deletes nothing: if a log row has no profile, the new
-- key is refused and the whole change rolls back. Find such rows first:
--   select count(*) from public.push_delivery_logs l
--   left join public.user_profiles p on p.id = l.user_id where p.id is null;

begin;

alter table public.push_delivery_logs drop constraint if exists push_delivery_logs_user_id_fkey;
alter table public.push_delivery_logs
  add constraint push_delivery_logs_user_id_fkey
  foreign key (user_id) references public.user_profiles (id) on delete cascade;

commit;
