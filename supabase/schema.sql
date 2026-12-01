-- ============================================================================
-- Speed Memory Pro — Esquema de base de datos y políticas RLS para Supabase
-- Ejecuta este script completo en el SQL Editor de tu proyecto Supabase.
-- ============================================================================

create extension if not exists pgcrypto;

-- Función auxiliar para actualizar automáticamente updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. TABLA: public.profiles
--    Guarda el plan del usuario ('free' | 'pro').
--    Seguridad estricta: el usuario puede leer su propio perfil, pero NUNCA
--    puede insertar, eliminar ni modificar la columna `plan` desde el cliente.
--    Solo `service_role` (Edge Functions / webhooks de pago) puede cambiarlo.
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- Protección adicional a nivel de trigger por si en el futuro se permite
-- actualizar otros campos del perfil: impide cambiar `plan` fuera de service_role
create or replace function public.protect_profile_plan()
returns trigger
language plpgsql
as $$
begin
  if new.plan is distinct from old.plan then
    if coalesce(auth.role(), '') <> 'service_role'
       and current_user not in ('postgres', 'supabase_admin') then
      raise exception 'No está permitido modificar la columna plan desde el cliente.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_plan on public.profiles;
create trigger trg_profiles_protect_plan
  before update on public.profiles
  for each row
  execute function public.protect_profile_plan();

-- Trigger automático: crea el perfil con plan 'free' al registrarse en auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, plan)
  values (new.id, 'free')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Backfill opcional para usuarios que ya existieran antes de ejecutar el script
insert into public.profiles (id, plan)
select id, 'free'
from auth.users
on conflict (id) do nothing;

-- RLS y permisos de public.profiles
alter table public.profiles enable row level security;

revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;
grant select on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- ============================================================================
-- 2. TABLA: public.user_sync
--    Almacena el estado sincronizado (config, panels, configPresets, casillero).
-- ============================================================================
create table if not exists public.user_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version int not null default 2 check (schema_version >= 1),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_sync_updated_at on public.user_sync;
create trigger trg_user_sync_updated_at
  before update on public.user_sync
  for each row
  execute function public.set_updated_at();

alter table public.user_sync enable row level security;

revoke all on public.user_sync from anon;
grant select, insert, update, delete on public.user_sync to authenticated;

drop policy if exists "user_sync_select_own" on public.user_sync;
create policy "user_sync_select_own"
  on public.user_sync
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_sync_insert_own" on public.user_sync;
create policy "user_sync_insert_own"
  on public.user_sync
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_sync_update_own" on public.user_sync;
create policy "user_sync_update_own"
  on public.user_sync
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_sync_delete_own" on public.user_sync;
create policy "user_sync_delete_own"
  on public.user_sync
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 3. TABLA: public.training_sessions
--    Preparada para futuras estadísticas e historial de entrenamiento.
-- ============================================================================
create table if not exists public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  discipline text not null check (discipline in ('decimals', 'binaries', 'figures', 'matrices', 'cards')),
  mode text not null check (mode in ('slow', 'fast')),
  length int not null check (length > 0),
  exposure_ms int not null check (exposure_ms > 0),
  accuracy numeric(5, 2) check (accuracy is null or (accuracy >= 0 and accuracy <= 100)),
  created_at timestamptz not null default now()
);

create index if not exists idx_training_sessions_user_created
  on public.training_sessions (user_id, created_at desc);

alter table public.training_sessions enable row level security;

revoke all on public.training_sessions from anon;
grant select, insert, update, delete on public.training_sessions to authenticated;

drop policy if exists "training_sessions_select_own" on public.training_sessions;
create policy "training_sessions_select_own"
  on public.training_sessions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "training_sessions_insert_own" on public.training_sessions;
create policy "training_sessions_insert_own"
  on public.training_sessions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "training_sessions_update_own" on public.training_sessions;
create policy "training_sessions_update_own"
  on public.training_sessions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "training_sessions_delete_own" on public.training_sessions;
create policy "training_sessions_delete_own"
  on public.training_sessions
  for delete
  to authenticated
  using (auth.uid() = user_id);
