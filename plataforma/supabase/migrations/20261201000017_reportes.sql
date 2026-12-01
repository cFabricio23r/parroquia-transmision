-- Reportes de la transmisión (2026-12-01): lo que pasó en cada transmisión hecha con la app.
--
-- La app pone el id, así que reintentar una subida no duplica. Nadie los cambia. La base pone quién lo
-- subió y cuándo, y se van solos a los 12 meses de subidos: no a los 12 de transmitidos, para que un
-- celular con la fecha mala no borre nada de más.

create table public.reportes (
  id uuid primary key,
  parroquia_id uuid not null references public.parroquias on delete cascade,
  usuario_id uuid null references auth.users on delete set null,
  -- El nombre al transmitir (nunca el correo); sale si se borra la cuenta.
  transmitio text null constraint reportes_transmitio check (char_length(transmitio) between 1 and 80),
  tipo text not null constraint reportes_tipo check (char_length(tipo) between 1 and 40),
  tipo_nombre text not null constraint reportes_tipo_nombre check (char_length(tipo_nombre) between 1 and 120),
  empezo timestamptz not null,
  termino timestamptz not null,
  completo boolean not null,
  resumen jsonb not null constraint reportes_resumen check (jsonb_typeof(resumen) = 'object' and pg_column_size(resumen) <= 4096),
  sucesos jsonb not null constraint reportes_sucesos check (jsonb_typeof(sucesos) = 'array' and pg_column_size(sucesos) <= 65536),
  subido_en timestamptz not null default now(),
  constraint reportes_duracion check (termino >= empezo and termino <= empezo + interval '24 hours')
);

create index reportes_por_parroquia on public.reportes (parroquia_id, empezo desc);
create index reportes_por_subida on public.reportes (subido_en);
create index reportes_por_usuario on public.reportes (usuario_id);

alter table public.reportes enable row level security;
revoke all on public.reportes from anon;
revoke update, truncate on public.reportes from authenticated;

create policy reportes_leer on public.reportes for select to authenticated
  using (public.es_miembro(parroquia_id) or public.es_admin());
create policy reportes_insertar on public.reportes for insert to authenticated
  with check ((public.es_miembro(parroquia_id) or public.es_admin()) and usuario_id = auth.uid());
create policy reportes_borrar on public.reportes for delete to authenticated
  using (public.es_miembro(parroquia_id) or public.es_admin());

create function public.reportes_antes() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.usuario_id := auth.uid();
    new.subido_en := now();
  end if;
  return new;
end;
$$;

create function public.reportes_sin_persona() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if new.usuario_id is null then
    new.transmitio := null;
  end if;
  return new;
end;
$$;

create function public.reportes_caducar() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.reportes r
    where r.subido_en < now() - interval '12 months' and r.id not in (select n.id from nuevas n);
  return null;
end;
$$;

create function public.reportes_registrar() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.registro (parroquia_id, usuario_id, accion, detalle)
  values (old.parroquia_id, auth.uid(), 'borrar_reporte',
    jsonb_build_object('fecha', to_char(old.empezo at time zone 'America/El_Salvador', 'YYYY-MM-DD')));
  return null;
end;
$$;

create trigger reportes_antes
  before insert on public.reportes
  for each row execute function public.reportes_antes();
create trigger reportes_sin_persona
  before update of usuario_id on public.reportes
  for each row execute function public.reportes_sin_persona();
create trigger reportes_caducar
  after insert on public.reportes
  referencing new table as nuevas
  for each statement execute function public.reportes_caducar();
-- Solo el borrado a mano: la purga y la cascada de la parroquia corren dentro de otro disparador.
create trigger reportes_registrar
  after delete on public.reportes
  for each row when (pg_trigger_depth() = 0) execute function public.reportes_registrar();

revoke all on function public.reportes_antes() from public, anon, authenticated;
revoke all on function public.reportes_sin_persona() from public, anon, authenticated;
revoke all on function public.reportes_caducar() from public, anon, authenticated;
revoke all on function public.reportes_registrar() from public, anon, authenticated;
