create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 snapshot jsonb not null
);
alter table public.profiles enable row level security;
create policy "Own profile only" on public.profiles for all to authenticated
 using (auth.uid() = id) with check (auth.uid() = id);
grant select,insert,update on public.profiles to authenticated;