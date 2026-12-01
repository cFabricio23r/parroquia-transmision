// La tarea 'semana' del sincronizador (plan 3b, Tarea 12): primero sube los cambios hechos en la
// app (uno por uno), después baja dos semanas y los tipos publicados. Nada corre en vivo: el
// sincronizador salta la tarea, y entre la subida y la bajada se vuelve a mirar.
// Además corre sola ESPERA_TRAS_CAMBIO_MS después de un cambio y al volver la red. Las reglas de la subida son
// las de vicaria/semana-sync.js y semana-panel.js.
import { validarConfigBajada } from '../copias/copias';
import { urlDePagina } from '../plataforma/direcciones';
import type { Limpiezas, Sincronizador, ContextoSincronizar } from '../sincronizar/sincronizar';
import { leerJson, pedirConPlazo, PLAZO_POR_DEFECTO_MS, type Resultado, type SesionSupabase } from '../supabase/cliente';
import type { AlmacenSemana, CacheSemana, Pendiente } from './almacen';
import { avisoBorrada, avisoPendiente, avisoSemana } from './avisos';
import { SEMANA } from './nucleo';
import { combinarConPendientes } from './pendientes';

export interface DepsSemana {
  /** El origen normalizado de la plataforma. */
  origen: string;
  fetch: typeof fetch;
  almacen: AlmacenSemana;
  ahora?: () => Date;
  plazoMs?: number;
}

type Base = Omit<ContextoSincronizar, 'momento'>;

/** Después de un cambio, cuánto se espera para subirlo. */
export const ESPERA_TRAS_CAMBIO_MS = 2000;

const dos = (n: number) => String(n).padStart(2, '0');

/** La fecha local del aparato, 'AAAA-MM-DD'. */
export function fechaLocal(d: Date): string {
  return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
}

function filaDe(parroquiaId: string, p: Pendiente, desde: 'web' | 'app'): Record<string, unknown> {
  const fila: Record<string, unknown> = {
    parroquia_id: parroquiaId,
    clave: p.clave,
    fecha: p.fecha,
    hora: p.hora,
    tipo: p.tipo,
    origen: p.origen,
  };
  if (p.origen === 'fija') fila.fija_id = p.fijaId;
  if (p.origen === 'serie') fila.serie_id = p.serieId;
  if (p.origen === 'unica') fila.id = p.clave.slice('unica:'.length);
  fila.datos = SEMANA.limpiarDatos(p.datos);
  fila.editada = true;
  fila.saltada = false;
  fila.actualizado_desde = desde;
  fila.actualizado_en = p.editadoEn;
  return fila;
}

type Respuesta<T> = { r: Resultado<T>; deAuth: boolean };

/**
 * Corre `fn` con la sesión. `deAuth`: el error no es la respuesta de PostgREST a este pedido sino de la
 * sesión (no había, o la renovación falló), así que no habla de esta transmisión.
 */
async function pedir<T>(c: Base, fn: (s: SesionSupabase) => Promise<Resultado<T>>): Promise<Respuesta<T>> {
  let deFn: Resultado<T> | null = null;
  const r = await c.sesion.conSesion(async (s) => (deFn = await fn(s)));
  return { r, deAuth: r !== deFn };
}

/** Respuestas pasajeras de PostgREST (plazo, «muy temprano», límite de pedidos): cortan y se reintenta después. */
const PASAJEROS: readonly number[] = [408, 425, 429];

/** 'rechazar' solo ante la respuesta de PostgREST a esta transmisión (un 4xx); si no, la subida se corta y queda todo. */
function clasificar(x: Respuesta<unknown>): 'ok' | 'rechazar' | 'cortar' {
  if (x.r.ok) return 'ok';
  const e = x.r.error;
  if (x.deAuth || e.tipo !== 'servidor' || PASAJEROS.includes(e.estado)) return 'cortar';
  return e.estado >= 400 && e.estado < 500 ? 'rechazar' : 'cortar';
}

/**
 * Sube un cambio. Las de una sola vez no van por upsert: la base no deja insertarlas «desde la app» y un upsert es un
 * insert. Se crean una vez (si ya está, no hace nada: reintentar no duplica) y se editan con PATCH. Recién creada, ya
 * quedó como está acá (`creadaEn`). Un PATCH sin filas es que la borraron en la web, o que la cuenta ya no puede con
 * esta parroquia: eso se pregunta aparte.
 */
async function subirUna(c: Base, p: Pendiente): Promise<Respuesta<unknown> & { borrada?: boolean; creadaEn?: string }> {
  const id = c.parroquia.id;
  const conflicto = 'parroquia_id,clave';
  if (p.origen !== 'unica') {
    return pedir(c, (s) => c.cliente.upsert<unknown>(s, 'transmisiones', [filaDe(id, p, 'app')], conflicto));
  }
  if (p.nueva) {
    const x = await pedir(c, (s) => c.cliente.insertarSiFalta<{ actualizado_en: string }>(s, 'transmisiones', [filaDe(id, p, 'web')], conflicto));
    if (!x.r.ok) return x;
    if (x.r.valor.length > 0) return { ...x, creadaEn: x.r.valor[0].actualizado_en };
  }
  const x = await pedir(c, (s) =>
    c.cliente.actualizar<unknown>(
      s,
      'transmisiones',
      { parroquia_id: 'eq.' + id, clave: 'eq.' + p.clave, select: 'clave' },
      {
        hora: p.hora,
        tipo: p.tipo,
        datos: SEMANA.limpiarDatos(p.datos),
        editada: true,
        actualizado_desde: 'app',
        actualizado_en: p.editadoEn,
      },
    ),
  );
  if (!x.r.ok || x.r.valor.length > 0) return x;
  const acceso = await pedir(c, (s) => c.cliente.seleccionar<unknown>(s, 'parroquias', { select: 'id', id: 'eq.' + id }));
  if (!acceso.r.ok) return acceso;
  return acceso.r.valor.length > 0 ? { ...x, borrada: true } : { r: { ok: false, error: { tipo: 'permiso' } }, deAuth: false };
}

/** Deja en la copia lo que se subió (o quita lo borrado): si la bajada que sigue falla, la lista no vuelve atrás. */
async function anotarEnCopia(c: Base, d: DepsSemana, p: Pendiente, x: { borrada?: boolean; creadaEn?: string }): Promise<void> {
  const cache = await d.almacen.leerCache(c.parroquia.slug);
  if (!cache) return;
  const filas = cache.transmisiones as Array<Record<string, unknown>>;
  const anterior = filas.find((f) => f.clave === p.clave);
  const otras = filas.filter((f) => f !== anterior);
  const fila: Record<string, unknown> = { id: null, fija_id: null, serie_id: null, ...anterior, ...filaDe(c.parroquia.id, p, 'app') };
  if (x.creadaEn) fila.actualizado_en = x.creadaEn;
  // Lo de Facebook lo conserva la base (el panel no lo manda).
  const facebook = (anterior?.datos as Record<string, unknown> | undefined)?.facebook;
  fila.datos = { ...(facebook ? { facebook } : {}), ...(fila.datos as object) };
  await d.almacen.guardarCache(c.parroquia.slug, { ...cache, transmisiones: x.borrada ? otras : [...otras, fila] });
}

async function subir(c: Base, d: DepsSemana): Promise<void> {
  const slug = c.parroquia.slug;
  const hoy = fechaLocal((d.ahora ?? (() => new Date()))());
  for (const p of await d.almacen.leerPendientes(slug)) {
    if (c.enVivo() || !c.sigueElegida()) return;
    if (p.rechazado) {
      // Un rechazo de un día que ya pasó no importa más.
      if (p.fecha < hoy) await d.almacen.quitarPendiente(slug, p.clave, p.editadoEn);
      continue;
    }
    const x = await subirUna(c, p);
    const k = clasificar(x);
    if (k === 'cortar') {
      console.warn('semana: subida cortada');
      return;
    }
    if (k === 'rechazar') {
      await d.almacen.marcarRechazado(slug, p.clave, p.editadoEn);
      continue;
    }
    await anotarEnCopia(c, d, p, x);
    await d.almacen.quitarPendiente(slug, p.clave, p.editadoEn, x.creadaEn);
    if (x.borrada) avisoBorrada.avisar(slug, p.clave);
  }
}

function filas<T>(r: Resultado<T[]>): T[] {
  if (!r.ok) throw new Error('semana: bajada ' + r.error.tipo);
  return r.valor;
}

async function bajarTipos(d: DepsSemana, slug: string, anterior: unknown): Promise<unknown> {
  const r = await pedirConPlazo(
    d.fetch,
    urlDePagina(d.origen, slug, 'config.json'),
    { method: 'GET', cache: 'no-store' },
    d.plazoMs ?? PLAZO_POR_DEFECTO_MS,
  );
  if (r === null || r.estado !== 200 || !validarConfigBajada(r.texto, slug).ok) return anterior;
  const c = leerJson(r.texto) as Record<string, unknown>;
  return c.tipos ?? null;
}

async function bajar(c: Base, d: DepsSemana): Promise<void> {
  const slug = c.parroquia.slug;
  const id = c.parroquia.id;
  const ahora = (d.ahora ?? (() => new Date()))();
  const desde = SEMANA.lunesDe(fechaLocal(ahora));
  const hasta = SEMANA.sumarDias(desde, 13);
  const desdeSeries = SEMANA.sumarDias(desde, -59);

  const fijas = filas(await c.sesion.conSesion((s) =>
    c.cliente.seleccionar<unknown>(s, 'transmisiones_fijas', {
      select: 'id,dia_semana,hora,tipo,datos,activa',
      parroquia_id: 'eq.' + id,
      activa: 'eq.true',
    })));
  const series = filas(await c.sesion.conSesion((s) =>
    c.cliente.seleccionar<unknown>(s, 'series', {
      select: 'id,nombre,tipo,inicio,dias,hora,datos',
      parroquia_id: 'eq.' + id,
      and: `(inicio.gte.${desdeSeries},inicio.lte.${hasta})`,
    })));
  const transmisiones = filas(await c.sesion.conSesion((s) =>
    c.cliente.seleccionar<unknown>(s, 'transmisiones', {
      select: 'id,clave,fecha,hora,tipo,datos,origen,fija_id,serie_id,saltada,editada,actualizado_en,actualizado_desde',
      parroquia_id: 'eq.' + id,
      and: `(fecha.gte.${desde},fecha.lte.${hasta})`,
      order: 'fecha.asc,hora.asc',
    })));

  const anterior = await d.almacen.leerCache(slug);
  const tipos = await bajarTipos(d, slug, anterior ? anterior.tipos : null);
  if (c.enVivo() || !c.sigueElegida()) return;

  const cache: CacheSemana = {
    version: 1,
    parroquiaId: id,
    desde,
    hasta,
    bajadaEn: new Date().toISOString(),
    fijas,
    series,
    transmisiones,
    tipos,
  };
  await d.almacen.guardarCache(slug, cache);

  // Los pendientes que la web ganó (guardó después) se descartan.
  const items = [desde, SEMANA.sumarDias(desde, 7)].flatMap((lunes) =>
    SEMANA.armarSemana({ lunes, fijas, series, transmisiones }),
  );
  const pendientes = await d.almacen.leerPendientes(slug);
  const { perdidos } = combinarConPendientes(items, pendientes);
  const hay = new Set(items.map((i) => i.clave));
  for (const p of pendientes) {
    if (perdidos.includes(p.clave)) await d.almacen.quitarPendiente(slug, p.clave, p.editadoEn);
    // Rechazado porque borraron el día (su fija o su serie): ya no hay dónde guardarlo.
    else if (p.rechazado && !p.nueva && !hay.has(p.clave) && p.fecha >= desde && p.fecha <= hasta) {
      await d.almacen.quitarPendiente(slug, p.clave, p.editadoEn);
      avisoBorrada.avisar(slug, p.clave);
    }
  }
}

/** Una corrida a la vez: dos juntas subirían dos veces lo mismo. Las demás esperan su turno. */
export function crearTareaSemana(d: DepsSemana): (c: Base) => Promise<void> {
  async function correr(c: Base): Promise<void> {
    if (c.enVivo() || !c.sigueElegida()) return;
    try {
      await subir(c, d);
      if (c.enVivo() || !c.sigueElegida()) return;
      await bajar(c, d);
    } finally {
      avisoSemana.avisar(c.parroquia.slug);
    }
  }
  let turno: Promise<unknown> = Promise.resolve();
  return (c) => {
    const p = turno.then(() => correr(c));
    turno = p.catch(() => undefined);
    return p;
  };
}

export interface DepsRegistroSemana extends DepsSemana {
  /** El contexto de ahora, o null si no se puede sincronizar (sin red, sin parroquia). */
  contexto(): Base | null;
}

/** Devuelve cómo pedir una corrida ya (al volver la red). */
export function registrarSemana(s: Sincronizador, l: Limpiezas, d: DepsRegistroSemana): () => void {
  const tarea = crearTareaSemana(d);
  s.registrarTarea('semana', ['abrir', 'antes-de-iniciar', 'al-terminar'], tarea);
  function ya(slug?: string): void {
    let c: Base | null = null;
    try {
      c = d.contexto();
      if (!c || (slug !== undefined && c.parroquia.slug !== slug) || c.enVivo() || !c.sigueElegida()) return;
    } catch {
      return; // si no se puede saber, no se corre: nunca se sube nada en vivo por error
    }
    tarea(c).catch(() => console.warn('sincronizar: semana falló'));
  }
  let espera: ReturnType<typeof setTimeout> | undefined;
  avisoPendiente.escuchar((slug) => {
    if (espera !== undefined) clearTimeout(espera);
    espera = setTimeout(() => {
      espera = undefined;
      ya(slug);
    }, ESPERA_TRAS_CAMBIO_MS);
  });
  l.registrar('semana', (a) => (a.tipo === 'parroquia' ? d.almacen.borrar(a.parroquia.slug) : d.almacen.borrarTodo()));
  return () => ya();
}
