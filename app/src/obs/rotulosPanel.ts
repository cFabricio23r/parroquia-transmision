// Los rótulos del panel de la PC, vistos desde el celular. Puro.
// El panel (vicaria/control-obs.js) y la app hablan por BroadcastCustomEvent de obs-websocket: el
// celular saluda y manda órdenes; el panel las ejecuta y contesta con su lista y sus estados. La app
// no decide nada: muestra lo que diga el panel. Nunca lanza: por ese canal puede llegar cualquier cosa.

export type RotuloPanel = { id: string; nombre: string; texto: string; falta: boolean };
export type EstadoRotulos = {
  /** 'falta': el panel de la PC no contesta (sin contraseña, cerrado o sin conectar). */
  panel: 'falta' | 'conectado';
  rotulos: RotuloPanel[];
  alAire: string | null;
  sigue: string | null;
  salieron: string[];
};
export const ROTULOS_INICIAL: EstadoRotulos = { panel: 'falta', rotulos: [], alAire: null, sigue: null, salieron: [] };

/** Cada cuánto saluda el celular. */
export const HOLA_MS = 10000;
/** Sin estado del panel en este tiempo, el panel se da por ausente. */
export const PANEL_AUSENTE_MS = 25000;

const PEV = 1;
const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** eventData de un CustomEvent -> el estado del panel de esta parroquia, o null si no lo es. */
export function leerEstadoPanel(datos: unknown, slug: string): EstadoRotulos | null {
  if (!esObjeto(datos) || datos.pev !== PEV || datos.parroquia !== slug || datos.de !== 'panel' || datos.tipo !== 'estado') return null;
  if (!Array.isArray(datos.rotulos)) return null;
  const rotulos: RotuloPanel[] = [];
  for (const r of datos.rotulos) {
    if (!esObjeto(r) || typeof r.id !== 'string' || !r.id || typeof r.nombre !== 'string' || !r.nombre) continue;
    if (rotulos.some((x) => x.id === r.id)) continue;
    rotulos.push({ id: r.id, nombre: r.nombre, texto: typeof r.texto === 'string' ? r.texto : '', falta: r.falta === true });
  }
  const esta = (v: unknown): string | null => (typeof v === 'string' && rotulos.some((r) => r.id === v) ? v : null);
  const salieron: string[] = [];
  if (Array.isArray(datos.salieron)) for (const id of datos.salieron) if (esta(id) && !salieron.includes(id)) salieron.push(id);
  return { panel: 'conectado', rotulos, alAire: esta(datos.alAire), sigue: esta(datos.sigue), salieron };
}

export type OrdenRotulo = { orden: 'mostrar'; id: string } | { orden: 'siguiente' } | { orden: 'ocultar' };

export function mensajeHola(slug: string): Record<string, unknown> {
  return { pev: PEV, parroquia: slug, de: 'celular', tipo: 'hola' };
}
export function mensajeOrden(slug: string, orden: OrdenRotulo): Record<string, unknown> {
  return { pev: PEV, parroquia: slug, de: 'celular', tipo: 'orden', ...orden };
}
