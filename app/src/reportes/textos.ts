// Los textos del resumen al terminar (TypeScript puro).
import type { Reporte, Resumen } from './tipos';

export const ESTADOS_SUBIDA = {
  subiendo: 'Subiendo el reporte…',
  subido: 'Reporte subido',
  sinRed: 'Sin internet. El reporte quedó guardado en este celular y se sube solo cuando vuelva la conexión.',
  fallo: 'No se pudo subir. Se intenta de nuevo al abrir la app.',
} as const;
export type EstadoSubida = keyof typeof ESTADOS_SUBIDA;

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const dos = (n: number) => String(n).padStart(2, '0');

/** «1:12:40», o «12:40» si no llega a una hora. */
export function textoDuracion(seg: number): string {
  if (!Number.isFinite(seg) || seg < 0) return '—';
  const s = Math.floor(seg);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}:${dos(m)}:${dos(s % 60)}` : `${m}:${dos(s % 60)}`;
}

/** Si cambió de transmisión pueden salir más que los de la primera: ahí «8 de 6» no dice nada. */
export function textoRotulos(r: Resumen['rotulos']): string {
  return r.total === null || r.salieron > r.total ? String(r.salieron) : `${r.salieron} de ${r.total}`;
}

export function textoSenal(c: Resumen['cortes']): string {
  if (c.cuantos === 0) return 'Sin cortes';
  const m = Math.floor(c.segundos / 60);
  const s = c.segundos % 60;
  const cuanto = m === 0 ? `${s} s` : s === 0 ? `${m} min` : `${m} min ${s} s`;
  return `${c.cuantos} ${c.cuantos === 1 ? 'corte' : 'cortes'} · ${cuanto}`;
}

export function textoBateriaReporte(b: Resumen['bateria']): string {
  return b.inicio === null || b.fin === null ? '—' : `${b.inicio} → ${b.fin} %`;
}

export function textoTitulo(r: Pick<Reporte, 'tipoNombre' | 'empezo' | 'transmitio'>): string {
  const f = new Date(r.empezo);
  const dia = `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}`;
  return [r.tipoNombre, dia, r.transmitio === null ? null : `transmitió ${r.transmitio}`].filter((x) => x !== null).join(' · ');
}
