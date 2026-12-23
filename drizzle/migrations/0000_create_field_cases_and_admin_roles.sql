create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create table public.admin_invites (
  email text primary key,
  created_at timestamptz not null default now()
);
grant all on public.admin_invites to service_role;
alter table public.admin_invites enable row level security;

create or replace function public.grant_invited_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    if new.email is not null and new.email_confirmed_at is not null
       and exists (select 1 from public.admin_invites where lower(email) = lower(new.email)) then
      insert into public.user_roles (user_id, role) values (new.id, 'admin')
      on conflict (user_id, role) do nothing;
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
revoke execute on function public.grant_invited_admin() from public, anon, authenticated;

create trigger on_auth_user_grant_invited_admin
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.grant_invited_admin();

create table public.field_cases (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  region text,
  work_type text,
  building_type text,
  work_date date not null default current_date,
  image_url text,
  content text not null default '',
  naver_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index field_cases_work_date_idx on public.field_cases (work_date desc, id);
grant select on public.field_cases to anon, authenticated;
grant insert, update, delete on public.field_cases to authenticated;
grant all on public.field_cases to service_role;
alter table public.field_cases enable row level security;

create policy "Anyone can read field cases" on public.field_cases
  for select to anon, authenticated using (true);
create policy "Admins can add field cases" on public.field_cases
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can edit field cases" on public.field_cases
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete field cases" on public.field_cases
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger field_cases_set_updated_at
  before update on public.field_cases
  for each row execute function public.set_updated_at();

create policy "Admins can view field case images" on storage.objects
  for select to authenticated
  using (bucket_id = 'field-case-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can upload field case images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'field-case-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can replace field case images" on storage.objects
  for update to authenticated
  using (bucket_id = 'field-case-images' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'field-case-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete field case images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'field-case-images' and (select public.has_role((select auth.uid()), 'admin')));