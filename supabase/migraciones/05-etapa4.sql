-- =====================================================
-- ETAPA 4: cancelaciones con motivo, inasistencias y cancelación automática
-- Migración ADITIVA. Pegar completo en Supabase > SQL Editor > Run (UNA sola vez)
-- =====================================================

-- 1. Datos de cancelación, llegada e inasistencia
alter table public.citas
  add column motivo_cancelacion text,
  add column cancelada_en timestamptz,
  add column cancelada_por text,
  add column llego_en timestamptz,
  add column inasistencia_en timestamptz;
alter table public.citas drop constraint citas_estado_check;
alter table public.citas add constraint citas_estado_check
  check (estado in ('pendiente', 'en curso', 'completada', 'cancelada', 'no asistio'));

-- Las citas canceladas ya existentes conservan su estado; se les marca fecha de forma aproximada
update public.citas set cancelada_en = creado, cancelada_por = 'sin dato', motivo_cancelacion = 'Sin motivo registrado (anterior a la Etapa 4)'
  where estado = 'cancelada' and cancelada_en is null;

-- Las citas canceladas o con inasistencia liberan el horario
drop index public.citas_sin_cruce;
create unique index citas_sin_cruce on public.citas (fecha, hora, barbero)
  where estado not in ('cancelada', 'no asistio') and barbero <> 'Sin asignar';
alter table public.citas drop constraint citas_sin_solape;
alter table public.citas add constraint citas_sin_solape
  exclude using gist (barbero_id with =, tstzrange(inicio, fin) with &&)
  where (estado not in ('cancelada', 'no asistio'));

create or replace function public.barbero_libre(p_b uuid, p_ini timestamptz, p_fin timestamptz, p_excluir uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare li timestamp := p_ini at time zone 'America/Bogota';
        lf timestamp := p_fin at time zone 'America/Bogota';
        d date := li::date; w integer := extract(dow from li)::integer;
begin
  if lf::date <> d then return false; end if;
  if not exists (select 1 from horarios_barbero h where h.barbero_id = p_b and h.dia = w
                 and h.inicio <= li::time and h.fin >= lf::time) then return false; end if;
  if exists (select 1 from descansos x where x.barbero_id = p_b and (x.dia is null or x.dia = w)
             and li::time < x.fin and lf::time > x.inicio) then return false; end if;
  if exists (select 1 from dias_libres l where l.barbero_id = p_b and l.fecha = d) then return false; end if;
  return not exists (select 1 from citas c where c.barbero_id = p_b and c.estado not in ('cancelada', 'no asistio')
    and c.id is distinct from p_excluir and tstzrange(c.inicio, c.fin) && tstzrange(p_ini, p_fin));
end $$;

-- 2. Nadie puede cancelar sin motivo (ni siquiera con una modificación directa)
create or replace function public.exigir_motivo_cancelacion() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.estado = 'cancelada' and old.estado is distinct from 'cancelada' then
    if char_length(trim(coalesce(new.motivo_cancelacion, ''))) < 8 then raise exception 'motivo_requerido'; end if;
    new.motivo_cancelacion := trim(new.motivo_cancelacion);
    new.cancelada_en := coalesce(new.cancelada_en, now());
    new.cancelada_por := coalesce(new.cancelada_por, coalesce(auth.jwt() ->> 'email', 'sistema'));
  elsif old.estado = 'cancelada' and new.estado <> 'cancelada' then
    new.cancelada_en := null; new.cancelada_por := null;      -- reactivada: el historial queda en la auditoría
  end if;
  if new.estado in ('en curso', 'completada') and new.llego_en is null then new.llego_en := now(); end if;
  return new;
end $$;
create trigger citas_motivo before update on public.citas
  for each row execute function public.exigir_motivo_cancelacion();

-- 3. Configuración: tolerancia y cancelación automática
create table public.configuracion (clave text primary key, valor text not null);
insert into public.configuracion values ('tolerancia_min', '5'), ('cancelacion_automatica', 'false');
alter table public.configuracion enable row level security;
create policy "ver configuracion" on public.configuracion for select using (true);
create policy "admin configura" on public.configuracion for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
grant select on public.configuracion to anon, authenticated;
grant insert, update, delete on public.configuracion to authenticated;

-- 4. El cliente cancela su cita indicando el motivo (obligatorio)
drop function public.cancelar_cita(uuid);
create function public.cancelar_cita(p_token uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(trim(coalesce(p_motivo, ''))) < 8 or char_length(p_motivo) > 200 then raise exception 'motivo_requerido'; end if;
  update citas set estado = 'cancelada', motivo_cancelacion = trim(p_motivo), cancelada_por = 'cliente'
  where token = p_token and estado = 'pendiente';
end $$;
revoke execute on function public.cancelar_cita(uuid, text) from public;
grant execute on function public.cancelar_cita(uuid, text) to anon, authenticated;

-- 5. El administrador cancela con motivo
create or replace function public.admin_cancelar_cita(p_cita uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if not es_admin() then raise exception 'no_autorizado'; end if;
  if char_length(trim(coalesce(p_motivo, ''))) < 8 or char_length(p_motivo) > 200 then raise exception 'motivo_requerido'; end if;
  select * into c from citas where id = p_cita;
  if not found then raise exception 'no_encontrada'; end if;
  if c.estado not in ('pendiente', 'en curso') then raise exception 'no_cancelable'; end if;
  update citas set estado = 'cancelada', motivo_cancelacion = trim(p_motivo),
         cancelada_por = 'administrador: ' || coalesce(auth.jwt() ->> 'email', '') where id = p_cita;
end $$;

-- 6. Llegada del cliente (la marca el administrador o el barbero de esa cita)
create or replace function public.marcar_llegada(p_cita uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select * into c from citas where id = p_cita;
  if not found then raise exception 'no_encontrada'; end if;
  if not (es_admin() or (c.barbero_id is not null and c.barbero_id = mi_barbero_id())) then raise exception 'no_autorizado'; end if;
  if c.estado <> 'pendiente' then raise exception 'transicion_invalida'; end if;
  update citas set llego_en = coalesce(llego_en, now()) where id = p_cita;
end $$;

-- 7. Inasistencia confirmada por el administrador (después de la hora de la cita)
create or replace function public.admin_marcar_inasistencia(p_cita uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if not es_admin() then raise exception 'no_autorizado'; end if;
  select * into c from citas where id = p_cita;
  if not found then raise exception 'no_encontrada'; end if;
  if c.estado <> 'pendiente' or c.llego_en is not null then raise exception 'transicion_invalida'; end if;
  if now() < c.inicio then raise exception 'cita_futura'; end if;
  update citas set estado = 'no asistio', inasistencia_en = now() where id = p_cita;
end $$;

-- 8. Inasistencia automática: solo citas pendientes SIN llegada marcada, pasada la tolerancia.
--    (Si el barbero se retrasa pero el cliente fue marcado como "llegó", nunca se toca.)
create or replace function public.procesar_inasistencias() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not (session_user in ('postgres', 'supabase_admin') or es_admin()) then raise exception 'no_autorizado'; end if;
  if coalesce((select valor from configuracion where clave = 'cancelacion_automatica'), 'false') <> 'true' then return 0; end if;
  update citas set estado = 'no asistio', inasistencia_en = now()
  where estado = 'pendiente' and llego_en is null
    and inicio + make_interval(mins => coalesce((select valor::integer from configuracion where clave = 'tolerancia_min'), 5)) < now();
  get diagnostics n = row_count;
  return n;
end $$;

-- 9. El barbero marca la llegada al iniciar; la lógica de estados queda igual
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

revoke execute on function public.admin_cancelar_cita(uuid, text), public.marcar_llegada(uuid),
  public.admin_marcar_inasistencia(uuid), public.procesar_inasistencias() from public;
grant execute on function public.admin_cancelar_cita(uuid, text), public.marcar_llegada(uuid),
  public.admin_marcar_inasistencia(uuid), public.procesar_inasistencias() to authenticated;

-- 10. Tarea programada cada minuto (requiere la extensión pg_cron; si no está activa,
--     la página también ejecuta el proceso mientras el administrador la tenga abierta)
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('procesar-inasistencias', '* * * * *', 'select public.procesar_inasistencias()');
exception when others then
  raise notice 'pg_cron no está disponible. Actívalo en Database > Extensions (pg_cron) y ejecuta: select cron.schedule(''procesar-inasistencias'', ''* * * * *'', ''select public.procesar_inasistencias()'');';
end $$;
