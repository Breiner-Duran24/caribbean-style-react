-- =====================================================
-- PASO PREVIO A LA ETAPA 4: privacidad y protección contra abuso
-- Migración ADITIVA. Pegar completo en Supabase > SQL Editor > Run (UNA sola vez)
-- =====================================================

-- 1. Constancia de la autorización de datos en cada cita
alter table public.citas
  add column acepto_datos boolean not null default false,
  add column acepto_en timestamptz;

-- 2. Límite de intentos por dirección IP (no se puede saltar desde el navegador)
create table public.intentos (
  ip text not null, accion text not null, creado timestamptz not null default now()
);
create index intentos_idx on public.intentos (ip, accion, creado);
alter table public.intentos enable row level security;   -- sin políticas: nadie la lee directamente

create or replace function public.registrar_intento(p_accion text, p_max integer, p_ventana interval)
returns void language plpgsql security definer set search_path = public as $$
declare h json := coalesce(nullif(current_setting('request.headers', true), '')::json, '{}'::json);
        v_ip text := nullif(trim(split_part(coalesce(h ->> 'cf-connecting-ip', h ->> 'x-forwarded-for', ''), ',', 1)), '');
begin
  if v_ip is null then return; end if;
  delete from intentos where creado < now() - interval '2 days';
  if (select count(*) from intentos where intentos.ip = v_ip and accion = p_accion
        and creado > now() - p_ventana) >= p_max then
    raise exception 'demasiados_intentos';
  end if;
  insert into intentos (ip, accion) values (v_ip, p_accion);
end $$;
revoke execute on function public.registrar_intento(text, integer, interval) from public;

-- 3. Reservas del cliente: exigen autorización de datos y limitan intentos (8 por hora por IP)
drop function public.crear_cita(uuid, text, text, integer, uuid, date, text);
create function public.crear_cita(p_token uuid, p_cliente text, p_telefono text, p_servicio integer,
  p_barbero uuid, p_fecha date, p_hora text, p_acepta boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare sv record; v_ini timestamptz; v_fin timestamptz; b uuid; bn text;
begin
  if not coalesce(p_acepta, false) then raise exception 'consentimiento_requerido'; end if;
  if p_telefono !~ '^3[0-9]{9}$' or char_length(trim(p_cliente)) < 5 or p_hora !~ '^[0-2][0-9]:[0-5][0-9]$'
    then raise exception 'datos_invalidos'; end if;
  select * into sv from servicios where id = p_servicio and activo;
  if not found then raise exception 'datos_invalidos'; end if;
  if (select count(*) from citas where telefono = p_telefono and estado = 'pendiente' and inicio > now()) >= 3
    then raise exception 'limite_citas'; end if;
  v_ini := (p_fecha + p_hora::time) at time zone 'America/Bogota';
  v_fin := v_ini + make_interval(mins => sv.duracion_min);
  if v_ini < now() then raise exception 'hora_no_disponible'; end if;
  if p_barbero is not null then
    if not barbero_libre(p_barbero, v_ini, v_fin, null) then raise exception 'hora_no_disponible'; end if;
    b := p_barbero;
  else
    select x.id into b from barberos x where x.activo and barbero_libre(x.id, v_ini, v_fin, null)
      order by (select count(*) from citas c where c.barbero_id = x.id and c.fecha = p_fecha and c.estado <> 'cancelada'), x.creado
      limit 1;
    if b is null then raise exception 'hora_no_disponible'; end if;
  end if;
  select nombre into bn from barberos where id = b;
  perform registrar_intento('cita', 8, interval '1 hour');
  begin
    insert into citas (token, cliente, telefono, servicio, precio, barbero, fecha, hora,
                       barbero_id, servicio_id, inicio, fin, acepto_datos, acepto_en)
    values (p_token, initcap(trim(p_cliente)), p_telefono, sv.nombre, sv.precio, bn, p_fecha, p_hora,
            b, sv.id, v_ini, v_fin, true, now());
  exception when exclusion_violation or unique_violation then raise exception 'hora_no_disponible';
  end;
  return jsonb_build_object('barbero', bn, 'fecha', p_fecha, 'hora', p_hora);
end $$;
revoke execute on function public.crear_cita(uuid, text, text, integer, uuid, date, text, boolean) from public;
grant execute on function public.crear_cita(uuid, text, text, integer, uuid, date, text, boolean) to anon, authenticated;

-- 4. Citas creadas por el administrador: si se guarda el celular, debe constar la autorización
drop function public.admin_crear_cita(text, text, integer, uuid, date, text);
create function public.admin_crear_cita(p_cliente text, p_telefono text, p_servicio integer,
  p_barbero uuid, p_fecha date, p_hora text, p_acepta boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare sv record; v_ini timestamptz; v_fin timestamptz; bn text; nid uuid;
begin
  if not es_admin() then raise exception 'no_autorizado'; end if;
  if char_length(trim(p_cliente)) < 2 or (p_telefono is not null and p_telefono !~ '^3[0-9]{9}$')
     or p_hora !~ '^[0-2][0-9]:[0-5][0-9]$' then raise exception 'datos_invalidos'; end if;
  if p_telefono is not null and not coalesce(p_acepta, false) then raise exception 'consentimiento_requerido'; end if;
  select * into sv from servicios where id = p_servicio and activo;
  if not found then raise exception 'datos_invalidos'; end if;
  select nombre into bn from barberos where id = p_barbero and activo;
  if bn is null then raise exception 'datos_invalidos'; end if;
  v_ini := (p_fecha + p_hora::time) at time zone 'America/Bogota';
  v_fin := v_ini + make_interval(mins => sv.duracion_min);
  if not barbero_libre(p_barbero, v_ini, v_fin, null) then raise exception 'hora_no_disponible'; end if;
  begin
    insert into citas (token, cliente, telefono, servicio, precio, barbero, fecha, hora,
                       barbero_id, servicio_id, inicio, fin, origen, acepto_datos, acepto_en)
    values (gen_random_uuid(), initcap(trim(p_cliente)), p_telefono, sv.nombre, sv.precio, bn, p_fecha, p_hora,
            p_barbero, sv.id, v_ini, v_fin, 'presencial', coalesce(p_acepta, false),
            case when p_acepta then now() end) returning id into nid;
  exception when exclusion_violation or unique_violation then raise exception 'hora_no_disponible';
  end;
  return nid;
end $$;
revoke execute on function public.admin_crear_cita(text, text, integer, uuid, date, text, boolean) from public;
grant execute on function public.admin_crear_cita(text, text, integer, uuid, date, text, boolean) to authenticated;

-- 5. Reseñas: se publican solo cuando el administrador las aprueba, y con límite por IP
alter table public.resenas add column aprobada boolean not null default false;
update public.resenas set aprobada = true;                      -- las que ya existían quedan publicadas
drop policy "todos ven resenas" on public.resenas;
drop policy "todos crean resenas" on public.resenas;
create policy "ver resenas aprobadas" on public.resenas for select using (aprobada);
create policy "admin ve resenas" on public.resenas for select to authenticated using (public.es_admin());
create policy "admin actualiza resenas" on public.resenas for update to authenticated
  using (public.es_admin()) with check (public.es_admin());
revoke insert on public.resenas from anon, authenticated;
grant update on public.resenas to authenticated;

create or replace function public.crear_resena(p_nombre text, p_texto text, p_estrellas integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(trim(p_nombre)) not between 2 and 40 or char_length(trim(p_texto)) not between 3 and 400
     or p_estrellas not between 1 and 5 then raise exception 'datos_invalidos'; end if;
  perform registrar_intento('resena', 3, interval '1 day');
  insert into resenas (nombre, texto, estrellas, aprobada) values (trim(p_nombre), trim(p_texto), p_estrellas, false);
end $$;
revoke execute on function public.crear_resena(text, text, integer) from public;
grant execute on function public.crear_resena(text, text, integer) to anon, authenticated;
