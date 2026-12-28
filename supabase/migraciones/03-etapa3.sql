-- =====================================================
-- ETAPA 3: panel administrativo (migración ADITIVA)
-- Pegar completo en Supabase > SQL Editor > Run (UNA sola vez)
-- No borra datos. Conserva todas las citas existentes.
-- =====================================================

-- 1. Citas presenciales: origen de la cita y teléfono opcional
alter table public.citas
  add column origen text not null default 'web' check (origen in ('web', 'presencial'));
alter table public.citas alter column telefono drop not null;
alter table public.citas drop constraint citas_cliente_check;
alter table public.citas add constraint citas_cliente_check check (char_length(cliente) between 2 and 60);

-- 2. Historial de auditoría de citas (quién, cuándo, qué cambió y qué se eliminó)
create table public.auditoria (
  id bigint generated always as identity primary key,
  tabla text not null, operacion text not null, registro_id uuid,
  antes jsonb, despues jsonb, usuario text,
  creado timestamptz not null default now()
);
alter table public.auditoria enable row level security;
create policy "admin lee auditoria" on public.auditoria for select to authenticated using (public.es_admin());
grant select on public.auditoria to authenticated;

create or replace function public.auditar_citas() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into auditoria (tabla, operacion, registro_id, antes, despues, usuario)
  values ('citas', tg_op, coalesce(new.id, old.id),
          case when tg_op <> 'INSERT' then to_jsonb(old) - 'token' end,
          case when tg_op <> 'DELETE' then to_jsonb(new) - 'token' end,
          coalesce(auth.jwt() ->> 'email', 'cliente/sistema'));
  return coalesce(new, old);
end $$;
create trigger citas_auditoria after insert or update or delete on public.citas
  for each row execute function public.auditar_citas();

-- 3. Si se cambia el nombre de un barbero, se actualiza en sus citas
create or replace function public.sincronizar_nombre_barbero() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.nombre <> old.nombre then update citas set barbero = new.nombre where barbero_id = new.id; end if;
  return new;
end $$;
create trigger barbero_renombrado after update of nombre on public.barberos
  for each row execute function public.sincronizar_nombre_barbero();

-- 4. El administrador crea citas (presenciales o por llamada), validando disponibilidad
create or replace function public.admin_crear_cita(p_cliente text, p_telefono text, p_servicio integer,
  p_barbero uuid, p_fecha date, p_hora text)
returns uuid language plpgsql security definer set search_path = public as $$
declare sv record; v_ini timestamptz; v_fin timestamptz; bn text; nid uuid;
begin
  if not es_admin() then raise exception 'no_autorizado'; end if;
  if char_length(trim(p_cliente)) < 2 or (p_telefono is not null and p_telefono !~ '^3[0-9]{9}$')
     or p_hora !~ '^[0-2][0-9]:[0-5][0-9]$' then raise exception 'datos_invalidos'; end if;
  select * into sv from servicios where id = p_servicio and activo;
  if not found then raise exception 'datos_invalidos'; end if;
  select nombre into bn from barberos where id = p_barbero and activo;
  if bn is null then raise exception 'datos_invalidos'; end if;
  v_ini := (p_fecha + p_hora::time) at time zone 'America/Bogota';
  v_fin := v_ini + make_interval(mins => sv.duracion_min);
  if not barbero_libre(p_barbero, v_ini, v_fin, null) then raise exception 'hora_no_disponible'; end if;
  begin
    insert into citas (token, cliente, telefono, servicio, precio, barbero, fecha, hora,
                       barbero_id, servicio_id, inicio, fin, origen)
    values (gen_random_uuid(), initcap(trim(p_cliente)), p_telefono, sv.nombre, sv.precio, bn, p_fecha, p_hora,
            p_barbero, sv.id, v_ini, v_fin, 'presencial') returning id into nid;
  exception when exclusion_violation or unique_violation then raise exception 'hora_no_disponible';
  end;
  return nid;
end $$;

-- 5. El administrador reprograma una cita pendiente (y opcionalmente cambia de barbero)
create or replace function public.admin_reprogramar(p_cita uuid, p_fecha date, p_hora text, p_barbero uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare c record; b uuid; bn text; v_ini timestamptz; v_fin timestamptz;
begin
  if not es_admin() then raise exception 'no_autorizado'; end if;
  if p_hora !~ '^[0-2][0-9]:[0-5][0-9]$' then raise exception 'datos_invalidos'; end if;
  select * into c from citas where id = p_cita;
  if not found then raise exception 'no_encontrada'; end if;
  if c.estado <> 'pendiente' then raise exception 'solo_pendientes'; end if;
  b := coalesce(p_barbero, c.barbero_id);
  if b is null then raise exception 'datos_invalidos'; end if;
  v_ini := (p_fecha + p_hora::time) at time zone 'America/Bogota';
  v_fin := v_ini + (c.fin - c.inicio);
  if not barbero_libre(b, v_ini, v_fin, c.id) then raise exception 'hora_no_disponible'; end if;
  select nombre into bn from barberos where id = b;
  update citas set fecha = p_fecha, hora = p_hora, inicio = v_ini, fin = v_fin, barbero_id = b, barbero = bn where id = c.id;
exception when exclusion_violation or unique_violation then raise exception 'hora_no_disponible';
end $$;

revoke execute on function public.admin_crear_cita(text, text, integer, uuid, date, text),
  public.admin_reprogramar(uuid, date, text, uuid) from public;
grant execute on function public.admin_crear_cita(text, text, integer, uuid, date, text),
  public.admin_reprogramar(uuid, date, text, uuid) to authenticated;
