-- Registro externo de sellos de integridad (solo inserción) · Ausentismo Laboral
-- Guarda SOLO el hash, el tipo y la matrícula: ningún dato del paciente.
create table if not exists public.sellos_hc (
  id bigint generated always as identity primary key,
  sello text not null,
  doc_id text not null,
  tipo text,
  matricula text,
  fecha_local timestamptz,
  fecha_servidor timestamptz not null default now(),
  unique (doc_id, sello)
);
alter table public.sellos_hc enable row level security;
drop policy if exists sellos_insert on public.sellos_hc;
create policy sellos_insert on public.sellos_hc for insert to anon, authenticated with check (true);
drop policy if exists sellos_select on public.sellos_hc;
create policy sellos_select on public.sellos_hc for select to anon, authenticated using (true);
-- Sin políticas de update ni delete: con RLS activo, nadie puede modificar ni borrar filas con la clave pública.
revoke update, delete, truncate on public.sellos_hc from anon, authenticated;
-- La fecha de verdad es fecha_servidor (reloj del servidor), no la del celular.
