-- =====================================================================
-- PERICIAS MÉDICO-LEGALES · tabla para guardar los casos en Supabase
-- Ejecutar UNA vez en Supabase > SQL Editor (después de supabase-optima-registros.sql,
-- que crea la función mi_rol()). Solo el DIRECTOR puede ver y guardar pericias.
-- =====================================================================
create table if not exists public.pericias (
  id          bigint generated always as identity primary key,
  titulo      text not null,
  datos       jsonb not null,
  dni         text generated always as (nullif(datos->>'dni','')) stored,   -- para cruzar con la historia clínica
  autor       uuid default auth.uid(),
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
-- si la tabla ya existia (version anterior) se completan las columnas que falten
alter table public.pericias add column if not exists titulo text;
alter table public.pericias add column if not exists datos jsonb;
alter table public.pericias add column if not exists dni text generated always as (nullif(datos->>'dni','')) stored;
alter table public.pericias add column if not exists autor uuid default auth.uid();
alter table public.pericias add column if not exists creado timestamptz not null default now();
alter table public.pericias add column if not exists actualizado timestamptz not null default now();
create index if not exists pericias_dni_idx on public.pericias (dni);

-- historial inalterable de versiones (cada guardado queda registrado)
create table if not exists public.pericias_versiones (
  id          bigint generated always as identity primary key,
  pericia_id  bigint not null,
  datos       jsonb not null,
  autor       uuid default auth.uid(),
  creado      timestamptz not null default now()
);

create or replace function public.pericias_version() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.pericias_versiones (pericia_id, datos) values (new.id, new.datos);
  return new;
end $$;

drop trigger if exists pericias_ver_t on public.pericias;
create trigger pericias_ver_t after insert or update on public.pericias
  for each row execute function public.pericias_version();

-- las versiones no se pueden modificar ni borrar
create or replace function public.pericias_ver_bloquear() returns trigger
language plpgsql as $$ begin raise exception 'El historial de versiones es inalterable'; end $$;
drop trigger if exists pericias_ver_b on public.pericias_versiones;
create trigger pericias_ver_b before update or delete on public.pericias_versiones
  for each row execute function public.pericias_ver_bloquear();

alter table public.pericias enable row level security;
alter table public.pericias_versiones enable row level security;

drop policy if exists pericias_dir on public.pericias;
create policy pericias_dir on public.pericias for all to authenticated
  using (public.mi_rol() = 'director') with check (public.mi_rol() = 'director');

drop policy if exists pericias_ver_leer on public.pericias_versiones;
create policy pericias_ver_leer on public.pericias_versiones for select to authenticated
  using (public.mi_rol() = 'director');

grant select, insert, update, delete on public.pericias to authenticated;
grant select on public.pericias_versiones to authenticated;
