-- Óptima Salud · Tarifas, facturación y presente automático
-- Ejecutar UNA vez en Supabase > SQL Editor > New query > Run.

-- 1) Tarifas por profesión (clave 'p:<profesión>') o por profesional (clave 'u:<id>')
create table if not exists public.tarifas (
  clave       text primary key,
  modo        text not null default 'hora' check (modo in ('hora','visita')),
  valor       numeric not null default 0,
  actualizado timestamptz not null default now()
);
alter table public.tarifas enable row level security;

drop policy if exists tarifas_director on public.tarifas;
create policy tarifas_director on public.tarifas for all to authenticated
  using (exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'director' and p.activo))
  with check (exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'director' and p.activo));

-- 2) Presente automático: cada profesional puede marcar presente en SUS turnos
--    y agendar su propio turno del día cuando ficha sin turno previo.
drop policy if exists turnos_propios_insert on public.turnos;
create policy turnos_propios_insert on public.turnos for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists turnos_propios_update on public.turnos;
create policy turnos_propios_update on public.turnos for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
