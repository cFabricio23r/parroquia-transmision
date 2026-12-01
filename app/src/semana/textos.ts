// Los textos de «Elegir transmisión» (spec 3b y plan 3b, Decisión 12) y dos cálculos puros.
import { formatoHora } from '../estado/formato';
import { SEMANA, type TipoCampos } from './nucleo';
import { fechaLocal } from './sincronizar';
import type { ItemApp } from './pendientes';

export const TEXTOS_SEMANA = {
  titulo: 'Transmisiones de hoy',
  vacioHoy: 'Hoy no hay transmisiones preparadas.',
  semana: 'Esta semana',
  volver: 'Volver a hoy',
  usar: 'Usar esta',
  editar: 'Editar',
  verSemana: 'Ver toda la semana',
  sinPreparar: 'Transmisión sin preparar',
  pie: 'Lo que edites aquí vuelve a la web cuando hay internet. Sin internet, usa lo último que bajó.',
  pendiente: 'Pendiente de subir',
  rechazado: 'No se pudo subir este cambio. Revísalo en la web.',
  tipoNoDisponible: 'Este tipo ya no está en la parroquia. Cámbialo en la web.',
  sinCache: 'Todavía no se bajó ninguna semana.',
  botonSemana: 'Transmisiones de la semana',
  sinTransmisiones: 'Sin transmisiones',
  proxima: 'Próxima',
  verPreparadas: 'Ver las transmisiones preparadas',
  sinPreparadas: 'No hay transmisiones preparadas',
} as const;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dos = (n: number) => String(n).padStart(2, '0');

function minutos(hora: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(hora);
  return m ? Number(m[1]) * 60 + Number(m[2]) : Number.NaN;
}

/** La clave de la próxima de hoy: la primera no saltada cuya hora es, como mucho, 60 min anterior a ahora. */
export function proximaDeHoy(items: readonly ItemApp[], ahora: Date): string | null {
  const hoy = fechaLocal(ahora);
  const ya = ahora.getHours() * 60 + ahora.getMinutes();
  const candidatas = items
    .filter((i) => i.fecha === hoy && !i.saltada && minutos(i.hora) >= ya - 60)
    .sort((a, b) => minutos(a.hora) - minutos(b.hora));
  return candidatas.length > 0 ? candidatas[0].clave : null;
}

/** «actualizado a las 6:42 p. m.» si fue hoy; si no, «actualizado el 14 nov, 6:42 p. m.». En la hora del celular, sin Intl. */
export function textoActualizado(iso: string, ahora: Date): string {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return '';
  const hora = formatoHora(dos(f.getHours()) + ':' + dos(f.getMinutes()));
  if (fechaLocal(f) === fechaLocal(ahora)) return 'actualizado a las ' + hora;
  return 'actualizado el ' + f.getDate() + ' ' + MESES[f.getMonth()] + ', ' + hora;
}

/** La tarjeta de Preparar: la próxima de hoy; si no queda ninguna, la que sigue en la semana. */
export function resumenSemana(items: readonly ItemApp[], tipos: TipoCampos[], bajadaEn: string | null, ahora: Date): string {
  const visibles = items.filter((i) => !i.saltada);
  if (visibles.length === 0) return bajadaEn === null ? TEXTOS_SEMANA.sinCache : TEXTOS_SEMANA.sinPreparadas;
  const hoy = fechaLocal(ahora);
  const deHoy = proximaDeHoy(visibles, ahora);
  const orden = (i: ItemApp) => i.fecha + ' ' + i.hora;
  const sigue =
    visibles.find((i) => i.clave === deHoy) ??
    visibles.filter((i) => i.fecha > hoy).sort((a, b) => (orden(a) < orden(b) ? -1 : 1))[0];
  if (!sigue) return TEXTOS_SEMANA.verPreparadas;
  const dia = sigue.fecha === hoy ? 'Hoy' : SEMANA.textoDia(sigue.fecha);
  return `${dia}, ${formatoHora(sigue.hora)} · ${SEMANA.tipoDeClave(tipos, sigue.tipo)?.nombre ?? sigue.tipo}`;
}

const DIAS_LARGOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES_LARGOS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** «Domingo 29 de noviembre», de 'AAAA-MM-DD'. */
export function diaLargo(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  const f = new Date(a, m - 1, d);
  return Number.isNaN(f.getTime()) ? '' : `${DIAS_LARGOS[f.getDay()]} ${d} de ${MESES_LARGOS[m - 1]}`;
}

/** Debajo del título: el día, cuándo se bajó la semana y si no hay internet. */
export function subtituloElegir(hoy: string, bajadaEn: string | null, hayRed: boolean, ahora: Date): string {
  return [diaLargo(hoy), bajadaEn ? textoActualizado(bajadaEn, ahora) : '', hayRed ? '' : 'sin internet']
    .filter((x) => x !== '')
    .join(' · ');
}

/** El estado de una transmisión sin el punto de color: el ícono lo pone la pantalla. */
export const sinPunto = (texto: string): string => texto.replace(/^●\s*/, '');
