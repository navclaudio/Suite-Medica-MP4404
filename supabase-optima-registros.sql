-- =====================================================================
-- ÓPTIMA SALUD · REGISTRO CLÍNICO INALTERABLE EN LA NUBE
-- Ejecutar UNA sola vez en Supabase > SQL Editor > New query > Run.
-- No borra ni modifica las tablas que ya tenés (pacientes, evoluciones,
-- fichajes, turnos, perfiles...): solo agrega lo nuevo.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- 1) Rol del usuario conectado (director, supervisor, ejecutivo, profesional)
create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = public as $$
  select rol from public.perfiles where id = auth.uid() and activo
$$;

-- 2) Tabla única de registros: cada alta o cambio es una fila nueva.
--    Nunca se modifica ni se borra (ver punto 4).
create sequence if not exists public.registros_seq;

create table if not exists public.registros (
  seq                 bigint primary key default nextval('public.registros_seq'),
  id                  uuid not null unique,            -- lo genera el celular (evita duplicados al reintentar)
  tipo                text not null,                   -- paciente, evolucion, turno, fichaje, farmacia, liquidacion, protocolo, plantilla, config, firma, acceso
  clave               text not null,                   -- identificador del dato dentro de su tipo
  dni                 text,
  op                  text not null default 'guardar', -- guardar | borrar
  datos               jsonb not null default '{}'::jsonb,
  autor               uuid,                            -- lo fija el servidor: usuario conectado
  autor_nombre        text,                            -- lo fija el servidor: nombre y matrícula
  creado              timestamptz,                     -- lo fija el servidor: hora oficial
  creado_dispositivo  timestamptz,                     -- hora que marcaba el celular (para comparar)
  dispositivo         text,
  hash_prev           text,
  hash                text
);
create index if not exists registros_tipo_clave on public.registros (tipo, clave);
create index if not exists registros_dni on public.registros (dni);
create index if not exists registros_autor on public.registros (autor);

-- 3) Sello: hora del servidor, autor real y hash SHA-256 encadenado
create or replace function public.registros_sellar() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  p  text;
  nm text;
begin
  if auth.uid() is null then
    raise exception 'Sin sesión: no se puede registrar';
  end if;
  select nombre || coalesce(' · ' || nullif(matricula, ''), '') into nm
    from public.perfiles where id = auth.uid() and activo;
  if nm is null then
    raise exception 'Usuario inexistente o dado de baja';
  end if;

  perform pg_advisory_xact_lock(7788991);            -- un sello por vez: la cadena no se cruza
  new.seq          := nextval('public.registros_seq');
  new.autor        := auth.uid();
  new.autor_nombre := nm;
  new.creado       := clock_timestamp();
  select hash into p from public.registros order by seq desc limit 1;
  new.hash_prev := coalesce(p, 'GENESIS_OPTIMA_SALUD');
  new.hash := encode(extensions.digest(
      new.hash_prev || '|' || new.id::text || '|' || new.tipo || '|' || new.clave || '|' ||
      coalesce(new.dni, '') || '|' || new.op || '|' || new.datos::text || '|' || new.autor::text || '|' ||
      to_char(new.creado at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'),
    'sha256'), 'hex');
  return new;
end $$;

drop trigger if exists registros_sellar on public.registros;
create trigger registros_sellar before insert on public.registros
  for each row execute function public.registros_sellar();

-- 4) Inalterable: prohibido modificar o borrar (incluso para el director)
create or replace function public.registros_inmutable() returns trigger
language plpgsql as $$
begin
  raise exception 'Los registros clínicos no se pueden modificar ni borrar (Ley 26.529). Las correcciones se cargan como un registro nuevo.';
end $$;

drop trigger if exists registros_no_update on public.registros;
create trigger registros_no_update before update or delete on public.registros
  for each row execute function public.registros_inmutable();
drop trigger if exists registros_no_truncate on public.registros;
create trigger registros_no_truncate before truncate on public.registros
  for each statement execute function public.registros_inmutable();

-- 5) Permisos por rol
alter table public.registros enable row level security;

drop policy if exists registros_leer on public.registros;
create policy registros_leer on public.registros for select to authenticated using (
  public.mi_rol() in ('director', 'supervisor', 'ejecutivo')
  or (public.mi_rol() = 'profesional' and tipo not in ('liquidacion', 'acceso'))
);

drop policy if exists registros_cargar on public.registros;
create policy registros_cargar on public.registros for insert to authenticated with check (
  public.mi_rol() is not null
  and (
    tipo = 'acceso'
    or (tipo = 'firma' and clave = auth.uid()::text)
    or (tipo in ('liquidacion', 'config', 'protocolo', 'plantilla') and public.mi_rol() = 'director')
    or (tipo in ('paciente', 'evolucion', 'turno', 'fichaje', 'farmacia') and public.mi_rol() in ('director', 'supervisor', 'profesional'))
  )
);
-- Sin políticas de UPDATE ni DELETE: nadie puede cambiar ni borrar filas.

-- 6) Auditoría forense: recalcula toda la cadena (solo el director)
create or replace function public.verificar_cadena()
returns table (total bigint, integra boolean, seq_error bigint, detalle text)
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  r    record;
  prev text := 'GENESIS_OPTIMA_SALUD';
  n    bigint := 0;
  h    text;
begin
  if public.mi_rol() is distinct from 'director' then
    raise exception 'Solo el director médico puede auditar la cadena';
  end if;
  for r in select * from public.registros order by seq loop
    n := n + 1;
    h := encode(extensions.digest(
        r.hash_prev || '|' || r.id::text || '|' || r.tipo || '|' || r.clave || '|' ||
        coalesce(r.dni, '') || '|' || r.op || '|' || r.datos::text || '|' || r.autor::text || '|' ||
        to_char(r.creado at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'),
      'sha256'), 'hex');
    if r.hash_prev is distinct from prev or r.hash is distinct from h then
      return query select n, false, r.seq, 'Registro alterado o cadena rota en el registro N° ' || r.seq;
      return;
    end if;
    prev := r.hash;
  end loop;
  return query select n, true, null::bigint, 'Cadena íntegra: ' || n || ' registros verificados';
end $$;

grant select, insert on public.registros to authenticated;
grant usage, select on sequence public.registros_seq to authenticated;
grant execute on function public.verificar_cadena() to authenticated;
grant execute on function public.mi_rol() to authenticated;

-- 7) ALTA DE PROFESIONALES (cada uno con su usuario y contraseña propios)
-- 7a) Cuando alguien se registra en Supabase Auth, se crea su perfil BLOQUEADO.
--     Hasta que el director lo habilite no puede ver ni cargar nada.
create or replace function public.perfil_nuevo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, email, nombre, profesion, matricula, telefono, rol, activo)
  values (new.id, lower(new.email),
          coalesce(new.raw_user_meta_data->>'nombre', new.email),
          coalesce(new.raw_user_meta_data->>'profesion', ''),
          coalesce(new.raw_user_meta_data->>'matricula', ''),
          coalesce(new.raw_user_meta_data->>'telefono', ''),
          'profesional', false)
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists perfil_nuevo on auth.users;
create trigger perfil_nuevo after insert on auth.users
  for each row execute function public.perfil_nuevo();

-- 7b) Solo el director habilita, cambia el rol o da de baja (no se borra a nadie)
create or replace function public.gestionar_perfil(
  p_id uuid, p_nombre text, p_profesion text, p_matricula text, p_telefono text, p_rol text, p_activo boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.mi_rol() is distinct from 'director' then
    raise exception 'Solo el director médico puede administrar usuarios';
  end if;
  if p_rol not in ('director', 'supervisor', 'ejecutivo', 'profesional') then
    raise exception 'Rol inválido';
  end if;
  update public.perfiles set
    nombre = coalesce(nullif(p_nombre, ''), nombre),
    profesion = coalesce(p_profesion, profesion),
    matricula = coalesce(p_matricula, matricula),
    telefono = coalesce(p_telefono, telefono),
    rol = p_rol, activo = p_activo
  where id = p_id;
end $$;

-- 7c) Solo el director puede blanquear la contraseña de un profesional
create or replace function public.cambiar_clave_usuario(p_id uuid, p_clave text)
returns void language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if public.mi_rol() is distinct from 'director' then
    raise exception 'Solo el director médico puede cambiar contraseñas de otros usuarios';
  end if;
  if length(coalesce(p_clave, '')) < 8 then
    raise exception 'La contraseña debe tener al menos 8 caracteres';
  end if;
  update auth.users set encrypted_password = extensions.crypt(p_clave, extensions.gen_salt('bf')), updated_at = now() where id = p_id;
end $$;

-- 7d) Todos los usuarios activos pueden ver los nombres del equipo
drop policy if exists perfiles_leer_equipo on public.perfiles;
create policy perfiles_leer_equipo on public.perfiles for select to authenticated using (public.mi_rol() is not null);

grant execute on function public.gestionar_perfil(uuid, text, text, text, text, text, boolean) to authenticated;
grant execute on function public.cambiar_clave_usuario(uuid, text) to authenticated;
grant select on public.perfiles to authenticated;

-- 8) PRIMERA VEZ: convertirte en director (cambiá el email por el tuyo y ejecutá solo esta línea)
-- Antes creá tu usuario en Supabase > Authentication > Users > Add user (con "Auto Confirm User" tildado).
-- update public.perfiles set rol = 'director', activo = true, nombre = 'Dr. Claudio Marcelo Navarrete', matricula = 'MP 4404' where email = 'TU_EMAIL@correo.com';
