// Qué transmisión está puesta en el panel, para la barra y Antes de iniciar. Sale del estado del panel, que
// es lo que va a salir al aire: si el voluntario cambia el tipo ahí, acá también cambia.
import { SEMANA, type TipoCampos } from '../semana/nucleo';
import { formatoHora } from './formato';

export type EnPanel = { tipo: string; nombre: string; faltan: number | null };
export type Elegida = { tipo: string; hora: string; fecha: string };

/** null si el estado no se entiende o el tipo no está entre los de la parroquia. */
export function leerEnPanel(json: string, tipos: TipoCampos[]): EnPanel | null {
  let e: unknown;
  try {
    e = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof e !== 'object' || e === null || typeof (e as { tipo?: unknown }).tipo !== 'string') return null;
  const tipo = SEMANA.tipoDeClave(tipos, (e as { tipo: string }).tipo);
  if (!tipo) return null;
  return { tipo: tipo.clave, nombre: tipo.nombre, faltan: SEMANA.contarFaltas(tipo, SEMANA.datosDeEstado(e, tipo)) };
}

export const mismaEnPanel = (a: EnPanel | null, b: EnPanel | null): boolean =>
  a?.tipo === b?.tipo && a?.nombre === b?.nombre && a?.faltan === b?.faltan;

/** La elegida de la semana sigue siendo la del panel. */
export const sigueElegida = (p: EnPanel, el: Elegida | null): el is Elegida => el !== null && p.tipo === el.tipo;

/** «Misa dominical · 9:00 a. m.»; con `hoy`, «Misa dominical · hoy, 9:00 a. m.» si es de hoy. null si no se sabe. */
export function lineaTransmision(p: EnPanel | null, el: Elegida | null, hoy?: string): string | null {
  if (p === null) return null;
  if (!sigueElegida(p, el)) return p.nombre;
  return `${p.nombre} · ${hoy !== undefined && el.fecha === hoy ? 'hoy, ' : ''}${formatoHora(el.hora)}`;
}

/** «datos completos», «falta 1 dato», «faltan 3 datos»; null si no se sabe. */
export function textoFaltan(faltan: number | null): string | null {
  if (faltan === null) return null;
  if (faltan === 0) return 'datos completos';
  return faltan === 1 ? 'falta 1 dato' : `faltan ${faltan} datos`;
}
