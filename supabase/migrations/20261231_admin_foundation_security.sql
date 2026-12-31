-- ============================================================================
-- NYXDRIPSTORE Phase 1: Admin Foundation Security Check Migration
-- Strictly non-destructive and idempotent.
--   - Does NOT recreate existing tables.
--   - Does NOT change existing admin permissions or promote any user.
--   - Tightens execution grant on public.is_admin() so anonymous callers
--     cannot invoke it directly; verified authenticated callers still can.
-- Run manually in Supabase Dashboard -> SQL Editor -> New Query if desired.
-- ============================================================================

do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'is_admin'
      and pg_get_function_identity_arguments(p.oid) = ''
  ) then
    revoke execute on function public.is_admin() from public, anon;
    grant execute on function public.is_admin() to authenticated;
  end if;
end;
$$;
