-- ============================================================================
-- NYXDRIPSTORE Registration & Profile Trigger Hardening Migration
-- Run in Supabase Dashboard -> SQL Editor -> New Query if users encounter
-- "Database error saving new user" or duplicate profile issues on Sign Up.
-- Safe to re-run (idempotent). Does NOT touch products or payment tables.
-- ============================================================================

-- 1. Ensure `profiles` has all expected columns with safe defaults
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists role text not null default 'customer';
alter table public.profiles add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.profiles add column if not exists updated_at timestamptz not null default timezone('utc', now());

-- 2. Harden role-escalation guard (allow auth/admin roles while blocking client edits)
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user not in ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role') then
    if new.role is distinct from old.role then
      raise exception 'Role cannot be changed by client users.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_role_escalation();

-- 3. Harden `handle_new_user()` so signup never fails on null metadata or creates duplicate rows
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb := case
    when jsonb_typeof(new.raw_user_meta_data) = 'object' then new.raw_user_meta_data
    else '{}'::jsonb
  end;
  v_name text;
  v_phone text;
begin
  v_name := coalesce(
    nullif(trim(v_meta->>'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Member'
  );
  v_phone := coalesce(trim(v_meta->>'phone'), '');

  insert into public.profiles (id, email, full_name, phone, role)
  values (new.id, new.email, v_name, v_phone, 'customer')
  on conflict (id) do update
    set
      email = coalesce(excluded.email, public.profiles.email),
      full_name = case
        when coalesce(trim(public.profiles.full_name), '') = '' then excluded.full_name
        else public.profiles.full_name
      end,
      phone = case
        when coalesce(trim(public.profiles.phone), '') = '' then excluded.phone
        else public.profiles.phone
      end,
      updated_at = timezone('utc', now());

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Backfill any auth users who do not yet have a `profiles` row (preserves existing admins)
insert into public.profiles (id, email, full_name, phone, role)
select
  u.id,
  u.email,
  coalesce(
    nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Member'
  ),
  coalesce(trim(u.raw_user_meta_data->>'phone'), ''),
  'customer'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

-- 5. Confirm RLS policies on `profiles` allow customers to read/update ONLY their own safe fields
alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;
grant insert, select, update on public.profiles to supabase_auth_admin;
