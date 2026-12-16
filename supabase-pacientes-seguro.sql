-- =====================================================================
-- PACIENTES (módulo Ausentismo) · CIERRA el acceso público a la tabla
-- Ejecutar UNA vez en Supabase > SQL Editor, DESPUÉS de supabase-optima-registros.sql
-- (necesita la función mi_rol()). Es seguro ejecutarlo varias veces.
--
-- QUÉ HACE: borra todas las políticas viejas (incluidas las que dejaban leer/escribir
-- con la clave pública), activa RLS y deja acceso solo a usuarios con sesión y rol
-- director / supervisor / profesional.
-- CONSECUENCIA: el ausentismo.html actual usa solo la clave pública, así que dejará de
-- sincronizar con la nube (sigue guardando en el celular). Para sincronizar hay que
-- pasarlo al login por usuario. Los datos que ya estén en la tabla NO se borran.
-- =====================================================================
create table if not exists public.pacientes (
  dni         text primary key,
  nombre      text,
  domicilio   text,
  obra_social text,
  diagnostico text
);

alter table public.pacientes enable row level security;

do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'pacientes' loop
    execute format('drop policy %I on public.pacientes', p.policyname);
  end loop;
end $$;

create policy pacientes_equipo on public.pacientes for all to authenticated
  using (public.mi_rol() in ('director', 'supervisor', 'profesional'))
  with check (public.mi_rol() in ('director', 'supervisor', 'profesional'));

revoke all on public.pacientes from anon;
grant select, insert, update, delete on public.pacientes to authenticated;

-- Verificación: debe devolver 1 sola política (pacientes_equipo) y ninguna para anon
select policyname, roles, cmd from pg_policies where schemaname = 'public' and tablename = 'pacientes';
