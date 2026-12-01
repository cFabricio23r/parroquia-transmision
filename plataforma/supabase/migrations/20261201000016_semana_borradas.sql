-- Una transmisión suelta borrada no vuelve a crearse (2026-12-01).
--
-- OBS y la app crean las sueltas con un id propio y reintentan si se pierde la respuesta. Si mientras tanto alguien
-- la borró en la web, el reintento la creaba otra vez. Ahora la base recuerda las claves borradas y ese insert no
-- hace nada (cero filas): el que reintenta lo toma como «la borraron», igual que al editar una que ya no está.
-- Cada clave se olvida a los 60 días: nadie reintenta algo de hace dos meses.

create table public.transmisiones_borradas (
  parroquia_id uuid not null references public.parroquias on delete cascade,
  clave text not null,
  en timestamptz not null default now(),
  primary key (parroquia_id, clave)
);
-- Sin políticas ni permisos: solo la usan las funciones de abajo.
alter table public.transmisiones_borradas enable row level security;
revoke all on public.transmisiones_borradas from public, anon, authenticated;

create function public.transmisiones_anotar_borrada() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- Si se está borrando la parroquia entera, no hay nada que recordar.
  if exists (select 1 from public.parroquias p where p.id = old.parroquia_id) then
    delete from public.transmisiones_borradas where en < now() - interval '60 days';
    insert into public.transmisiones_borradas (parroquia_id, clave) values (old.parroquia_id, old.clave)
      on conflict (parroquia_id, clave) do update set en = now();
  end if;
  return null;
end;
$$;

create function public.transmisiones_no_revivir() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.transmisiones_borradas b where b.parroquia_id = new.parroquia_id and b.clave = new.clave) then
    return null;
  end if;
  return new;
end;
$$;

create trigger transmisiones_borrada
  after delete on public.transmisiones
  for each row when (old.origen = 'unica') execute function public.transmisiones_anotar_borrada();
-- Corre después de transmisiones_antes (orden alfabético), con la clave ya revisada.
create trigger transmisiones_no_revivir
  before insert on public.transmisiones
  for each row when (new.origen = 'unica') execute function public.transmisiones_no_revivir();

revoke all on function public.transmisiones_anotar_borrada() from public, anon, authenticated;
revoke all on function public.transmisiones_no_revivir() from public, anon, authenticated;
