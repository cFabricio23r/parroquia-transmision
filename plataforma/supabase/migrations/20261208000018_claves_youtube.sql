-- Clave de YouTube de la parroquia (app Parroquia en vivo: «También en YouTube»).
--
-- claves_youtube: la clave de transmisión del canal de YouTube de la parroquia, con la misma forma
-- que claves_transmision (la de Facebook). El servidor de YouTube es fijo en la app y no va a la
-- base. La clave vive SOLO acá: nunca en config.json, en lo publicado, en Storage ni en el registro.
-- El editor nunca la vuelve a leer: solo lee guardada_en.
--
-- Advertencia honesta: un coordinador de la parroquia, con su sesión, puede leer la clave (la app
-- la baja así); nadie de otra parroquia ni un anónimo. No se cifra, igual que la de Facebook.

create table public.claves_youtube (
  parroquia_id uuid primary key references public.parroquias on delete cascade,
  clave text not null check (char_length(clave) between 1 and 200 and clave !~ '[[:space:]]'),
  guardada_en timestamptz not null default now(),
  guardada_por uuid null references auth.users on delete set null
);

alter table public.claves_youtube enable row level security;
-- Defensa en profundidad, como en 20261114000011_app_y_transmision.sql: los anónimos ni siquiera tienen permiso.
revoke all on public.claves_youtube from anon;

create policy claves_youtube_leer on public.claves_youtube for select to authenticated
  using (public.es_miembro(parroquia_id) or public.es_admin());
create policy claves_youtube_insertar on public.claves_youtube for insert to authenticated
  with check (public.es_miembro(parroquia_id) or public.es_admin());
create policy claves_youtube_actualizar on public.claves_youtube for update to authenticated
  using (public.es_miembro(parroquia_id) or public.es_admin())
  with check (public.es_miembro(parroquia_id) or public.es_admin());
create policy claves_youtube_borrar on public.claves_youtube for delete to authenticated
  using (public.es_miembro(parroquia_id) or public.es_admin());
