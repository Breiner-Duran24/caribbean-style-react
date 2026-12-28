-- =====================================================
-- ETAPA 2: cuentas y panel de barberos (migración ADITIVA)
-- Pegar completo en Supabase > SQL Editor > Run (UNA sola vez)
-- =====================================================

-- Correo de acceso de cada barbero (solo lo ve el administrador)
create table public.barbero_accesos (
  barbero_id uuid primary key references public.barberos(id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+$')
);
create unique index barbero_accesos_email on public.barbero_accesos (email);
alter table public.barbero_accesos enable row level security;
create policy "admin maneja accesos" on public.barbero_accesos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.barbero_accesos to authenticated;

-- ¿Qué barbero es la persona que inició sesión?
create or replace function public.mi_barbero_id() returns uuid
language sql stable security definer set search_path = public as $$
  select b.id from barbero_accesos a join barberos b on b.id = a.barbero_id
  where a.email = lower(coalesce(auth.jwt() ->> 'email', '')) and b.activo
  limit 1;
$$;

-- Rol de quien inició sesión: admin, barbero o ninguno
create or replace function public.mi_rol() returns jsonb
language sql stable security definer set search_path = public as $$
  select case
    when public.es_admin() then jsonb_build_object('rol', 'admin')
    when public.mi_barbero_id() is not null then
      (select jsonb_build_object('rol', 'barbero', 'barbero_id', b.id, 'nombre', b.nombre)
         from barberos b where b.id = public.mi_barbero_id())
    else jsonb_build_object('rol', null) end;
$$;

-- Cada barbero SOLO puede leer sus propias citas
create policy "barbero ve sus citas" on public.citas
  for select to authenticated
  using (barbero_id is not null and barbero_id = public.mi_barbero_id());

-- El barbero cambia el estado solo de SUS citas, con transiciones permitidas:
-- pendiente -> en curso -> completada (y pendiente -> completada). Solo citas de hoy o anteriores.
create or replace function public.barbero_cambiar_estado(p_cita uuid, p_estado text)
returns void language plpgsql security definer set search_path = public as $$
declare c record; me uuid := public.mi_barbero_id();
begin
  if me is null then raise exception 'no_autorizado'; end if;
  select * into c from citas where id = p_cita and barbero_id = me;
  if not found then raise exception 'no_autorizado'; end if;
  if c.fecha > (now() at time zone 'America/Bogota')::date then raise exception 'cita_futura'; end if;
  if not ((c.estado = 'pendiente' and p_estado in ('en curso', 'completada'))
       or (c.estado = 'en curso' and p_estado = 'completada'))
    then raise exception 'transicion_invalida'; end if;
  update citas set estado = p_estado where id = p_cita;
end $$;

revoke execute on function public.mi_barbero_id(), public.mi_rol(),
  public.barbero_cambiar_estado(uuid, text) from public;
grant execute on function public.mi_barbero_id(), public.mi_rol(),
  public.barbero_cambiar_estado(uuid, text) to authenticated;
