-- =====================================================
-- Caribbean Style Barber Shop: tablas y seguridad
-- Pegar completo en Supabase > SQL Editor y tocar "Run"
-- ANTES: cambia TU_CORREO_AQUI (al final) por el correo
-- con el que el administrador va a iniciar sesión.
-- =====================================================

create extension if not exists pgcrypto;

-- Administradores (correos que pueden entrar al panel)
create table public.admins (email text primary key);

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Barberos
create table public.barberos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 40),
  activo boolean not null default true,
  creado timestamptz not null default now()
);

-- Citas
create table public.citas (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique,
  cliente text not null check (char_length(cliente) between 5 and 60),
  telefono text not null check (telefono ~ '^3[0-9]{9}$'),
  servicio text not null,
  precio integer not null check (precio >= 0),
  barbero text not null default 'Sin asignar',
  fecha date not null,
  hora text not null check (hora ~ '^[0-2][0-9]:[0-5][0-9]$'),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'en curso', 'completada', 'cancelada')),
  creado timestamptz not null default now()
);

-- Evita que un mismo barbero tenga dos citas a la misma hora
create unique index citas_sin_cruce on public.citas (fecha, hora, barbero)
  where estado <> 'cancelada' and barbero <> 'Sin asignar';

-- Reseñas
create table public.resenas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 40),
  texto text not null check (char_length(texto) between 3 and 400),
  estrellas integer not null check (estrellas between 1 and 5),
  creado timestamptz not null default now()
);

-- Seguridad por filas (RLS)
alter table public.admins enable row level security;
alter table public.barberos enable row level security;
alter table public.citas enable row level security;
alter table public.resenas enable row level security;

create policy "todos ven barberos" on public.barberos
  for select using (true);
create policy "admin maneja barberos" on public.barberos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy "cliente crea cita" on public.citas
  for insert to anon, authenticated
  with check (estado = 'pendiente'
              and fecha >= (now() at time zone 'America/Bogota')::date);
create policy "admin ve citas" on public.citas
  for select to authenticated using (public.es_admin());
create policy "admin edita citas" on public.citas
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin borra citas" on public.citas
  for delete to authenticated using (public.es_admin());

create policy "todos ven resenas" on public.resenas
  for select using (true);
create policy "todos crean resenas" on public.resenas
  for insert to anon, authenticated with check (true);
create policy "admin borra resenas" on public.resenas
  for delete to authenticated using (public.es_admin());

-- Funciones para el cliente (solo ve SU cita con su código privado)
create or replace function public.mi_cita(p_token uuid)
returns table (servicio text, precio integer, barbero text, fecha date, hora text, estado text)
language sql stable security definer set search_path = public as $$
  select servicio, precio, barbero, fecha, hora, estado
  from public.citas where token = p_token;
$$;

create or replace function public.cancelar_cita(p_token uuid) returns void
language sql security definer set search_path = public as $$
  update public.citas set estado = 'cancelada'
  where token = p_token and estado = 'pendiente';
$$;

-- Horas ocupadas de un barbero (sin mostrar datos de clientes)
create or replace function public.horas_ocupadas(p_fecha date, p_barbero text)
returns table (hora text)
language sql stable security definer set search_path = public as $$
  select hora from public.citas
  where fecha = p_fecha and barbero = p_barbero and estado <> 'cancelada';
$$;

-- Permisos de acceso
grant usage on schema public to anon, authenticated;
grant select on public.barberos, public.resenas to anon, authenticated;
grant insert on public.citas, public.resenas to anon, authenticated;
grant select, update, delete on public.citas to authenticated;
grant insert, update, delete on public.barberos to authenticated;
grant delete on public.resenas to authenticated;

revoke execute on function public.mi_cita(uuid), public.cancelar_cita(uuid),
  public.horas_ocupadas(date, text), public.es_admin() from public;
grant execute on function public.mi_cita(uuid), public.cancelar_cita(uuid),
  public.horas_ocupadas(date, text) to anon, authenticated;
grant execute on function public.es_admin() to authenticated;

-- Administrador: cambia TU_CORREO_AQUI por tu correo real
insert into public.admins (email) values ('TU_CORREO_AQUI');
