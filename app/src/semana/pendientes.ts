// Combina la semana bajada con los cambios de la app que todavía no se subieron (plan 3b,
// Decisión 10): gana lo último que se guardó.
import type { Pendiente } from './almacen';
import { SEMANA, type FilaTransmision, type ItemSemana } from './nucleo';

export type ItemApp = ItemSemana & { pendiente: boolean; rechazado: boolean };

/** Las transmisiones de la copia más las agregadas en la app que todavía no están en la nube. */
export function conNuevas(transmisiones: readonly unknown[], pendientes: readonly Pendiente[]): unknown[] {
  const hay = new Set(transmisiones.map((t) => (t as { clave?: unknown } | null)?.clave));
  const nuevas = pendientes
    .filter((p) => p.nueva && !hay.has(p.clave))
    .map((p): Omit<FilaTransmision, 'actualizado_en' | 'actualizado_desde'> & { actualizado_en: null; actualizado_desde: null } => ({
      id: p.clave.slice('unica:'.length),
      clave: p.clave,
      fecha: p.fecha,
      hora: p.hora,
      tipo: p.tipo,
      datos: p.datos,
      origen: 'unica',
      fija_id: null,
      serie_id: null,
      saltada: false,
      editada: false,
      actualizado_en: null,
      actualizado_desde: null,
    }));
  return [...transmisiones, ...nuevas];
}

/** Esta semana (de lunes a domingo) y lo que sigue hasta seis días después de hoy. */
export function itemsHasta(
  hoy: string,
  e: { fijas: unknown[]; series: unknown[]; transmisiones: unknown[] },
  pendientes: readonly Pendiente[],
): ItemApp[] {
  const lunes = SEMANA.lunesDe(hoy);
  const fin = SEMANA.sumarDias(hoy, 6);
  const transmisiones = conNuevas(e.transmisiones, pendientes);
  const items = [lunes, SEMANA.sumarDias(lunes, 7)]
    .flatMap((l) => SEMANA.armarSemana({ lunes: l, fijas: e.fijas, series: e.series, transmisiones }))
    .filter((i) => i.fecha <= fin);
  return combinarConPendientes(items, pendientes).items;
}

// Un UUID v4. Hermes no trae crypto.randomUUID.
/** Hermes no trae crypto.randomUUID. */
export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const n = Math.floor(Math.random() * 16);
    return (c === 'x' ? n : (n & 3) | 8).toString(16);
  });
}

/** Una transmisión de una sola vez agregada en la app: el ítem y el pendiente que la crea. */
export function transmisionNueva(
  e: { fecha: string; hora: string; tipo: string; datos: Record<string, unknown> },
  ahora: Date,
): { item: ItemApp; pendiente: Pendiente } {
  const id = uuid();
  const clave = SEMANA.claveUnica(id);
  const comun = { clave, fecha: e.fecha, hora: e.hora, tipo: e.tipo, datos: e.datos, origen: 'unica' as const, fijaId: null, serieId: null };
  return {
    item: {
      ...comun,
      serie: null,
      diaSemanaFija: null,
      id,
      saltada: false,
      editada: false,
      actualizadoEn: null,
      actualizadoDesde: null,
      pendiente: true,
      rechazado: false,
    },
    pendiente: { ...comun, editadoEn: ahora.toISOString(), rechazado: false, nueva: true },
  };
}

function ms(iso: string | null): number {
  if (!iso) return Number.NaN;
  return Date.parse(iso);
}

/**
 * Cada ítem con su pendiente (por `clave`):
 * - rechazado → los datos del servidor, con `rechazado: true`;
 * - el servidor guardó después (`actualizadoEn` > `editadoEn`) → ganó la web: sale el del
 *   servidor y la clave va a `perdidos`;
 * - si no → la hora, el tipo y los datos del pendiente, con `pendiente: true`.
 */
export function combinarConPendientes(
  items: readonly ItemSemana[],
  pendientes: readonly Pendiente[],
): { items: ItemApp[]; perdidos: string[] } {
  const porClave = new Map(pendientes.map((p) => [p.clave, p] as const));
  const perdidos: string[] = [];
  const salida = items.map((it): ItemApp => {
    const p = porClave.get(it.clave);
    if (!p) return { ...it, pendiente: false, rechazado: false };
    if (p.rechazado) return { ...it, pendiente: false, rechazado: true };
    if (ms(it.actualizadoEn) > ms(p.editadoEn)) {
      perdidos.push(it.clave);
      return { ...it, pendiente: false, rechazado: false };
    }
    return { ...it, hora: p.hora, tipo: p.tipo, datos: { ...p.datos }, editada: true, pendiente: true, rechazado: false };
  });
  return { items: salida, perdidos };
}
