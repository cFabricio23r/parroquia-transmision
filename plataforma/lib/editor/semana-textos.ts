// Textos de la sección «Semana» (plan 3b, Decisión 12). Puro: servidor y cliente.
import { fechaHoraCorta, MESES, MESES_CORTOS } from '../fecha';
import { SEMANA, type FilaSerie, type ItemSemana, type Origen, type TipoCampos } from '../semana';

export const AVISO_TIPO_EDITOR = 'Este tipo ya no está en la parroquia. Cámbialo.';

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const;

const partes = (f: string) => ({ anio: Number(f.slice(0, 4)), mes: Number(f.slice(5, 7)) - 1, dia: Number(f.slice(8, 10)) });

/** «16 – 22 de noviembre de 2026», «30 de noviembre – 6 de diciembre de 2026» o con los dos años. */
export function rangoSemana(lunes: string): string {
  const a = partes(lunes);
  const b = partes(SEMANA.sumarDias(lunes, 6));
  const fin = `${b.dia} de ${MESES[b.mes]} de ${b.anio}`;
  if (a.anio !== b.anio) return `${a.dia} de ${MESES[a.mes]} de ${a.anio} – ${fin}`;
  if (a.mes !== b.mes) return `${a.dia} de ${MESES[a.mes]} – ${fin}`;
  return `${a.dia} – ${fin}`;
}

/** «Jueves». */
export function nombreDia(fecha: string): string {
  const d = DIAS[SEMANA.diaSemana(fecha) - 1];
  return `${d[0].toUpperCase()}${d.slice(1)}`;
}

/** «19 nov». */
export function diaCorto(fecha: string): string {
  const p = partes(fecha);
  return `${p.dia} ${MESES_CORTOS[p.mes]}`;
}

/** «Domingo 29 de noviembre». */
export function diaLargo(fecha: string): string {
  const p = partes(fecha);
  return `${nombreDia(fecha)} ${p.dia} de ${MESES[p.mes]}`;
}

/** «18:30» → «6:30» y «p. m.». */
export function horaDoce(hora: string): { hora: string; periodo: 'a. m.' | 'p. m.' } {
  const h = Number(hora.slice(0, 2));
  return { hora: `${h % 12 || 12}:${hora.slice(3, 5)}`, periodo: h < 12 ? 'a. m.' : 'p. m.' };
}

/** «6:30 p. m.». */
export function textoHora(hora: string): string {
  const h = horaDoce(hora);
  return `${h.hora} ${h.periodo}`;
}

export const ORIGENES: Record<Origen, string> = { fija: 'Fija', serie: 'Serie', unica: 'Única' };

/** El título de la fila: el tipo o, en una serie, su nombre y el día que le toca. */
export function tituloItem(item: ItemSemana, nombreTipo: string): string {
  return item.serie ? `${item.serie.nombre} · día ${item.serie.dia}` : nombreTipo;
}

/** El título del vivo: el que se escribió o, si no hay, «Tipo · Parroquia». */
export function tituloFacebook(datos: unknown, nombreTipo: string, parroquia: string): string {
  return SEMANA.leerCampo(datos, 'facebook.titulo').trim() || `${nombreTipo} · ${parroquia}`;
}

/** «Falta 1 texto», «Faltan 3 textos», «Listo» o «Tipo no disponible». */
export function textoFaltas(faltan: number | null): string {
  if (faltan === null) return 'Tipo no disponible';
  if (faltan === 0) return 'Listo';
  return faltan === 1 ? 'Falta 1 texto' : `Faltan ${faltan} textos`;
}

/** «Falta 1 de 6» en la ventana de los textos; los opcionales no cuentan. */
export function textoFaltasDe(tipo: TipoCampos | null, datos: Record<string, unknown>): string {
  const faltan = SEMANA.contarFaltas(tipo, datos);
  if (!tipo || faltan === null) return textoFaltas(null);
  if (faltan === 0) return textoFaltas(0);
  const total = SEMANA.camposDeTipo(tipo).filter((c) => !c.opcional).length;
  return `${faltan === 1 ? 'Falta' : 'Faltan'} ${faltan} de ${total}`;
}

export const textoConteo = (n: number): string => (n === 1 ? '1 transmisión' : `${n} transmisiones`);

/** «29 nov – 7 dic · 9 días». */
export function diasSerie(s: Pick<FilaSerie, 'inicio' | 'dias'>): string {
  if (s.dias === 1) return `${diaCorto(s.inicio)} · 1 día`;
  return `${diaCorto(s.inicio)} – ${diaCorto(SEMANA.sumarDias(s.inicio, s.dias - 1))} · ${s.dias} días`;
}

/** Qué día de la serie es hoy, o null si hoy no toca. */
export function diaDeSerie(s: Pick<FilaSerie, 'inicio' | 'dias'>, hoy: string): number | null {
  const n = Math.round((Date.parse(hoy) - Date.parse(s.inicio)) / 86_400_000) + 1;
  return n >= 1 && n <= s.dias ? n : null;
}

/** «Cambiado desde la app el 5 nov, 10:12», o null si el último cambio no vino de la app. */
export function cambiadoDesdeApp(item: ItemSemana): string | null {
  if (item.actualizadoDesde !== 'app' || !item.actualizadoEn) return null;
  return `Cambiado desde la app el ${fechaHoraCorta(item.actualizadoEn)}`;
}

/** «Editar el jueves 19, 6:00 p. m., Hora Santa». */
export function etiquetaAccion(accion: string, item: ItemSemana, nombreTipo: string): string {
  return `${accion} el ${DIAS[SEMANA.diaSemana(item.fecha) - 1]} ${Number(item.fecha.slice(8, 10))}, ${textoHora(item.hora)}, ${nombreTipo}`;
}

/** Título y descripción del vivo de Facebook (spec facebook-en-vivo-directo, 2026-11-27). */
export const ETIQUETA_FB_TITULO = 'Título en Facebook (opcional)';
export const ETIQUETA_FB_DESCRIPCION = 'Descripción en Facebook (opcional)';
export const AYUDA_FB_TITULO = 'Si lo dejas vacío, sale «Tipo · Parroquia». Hasta 254 caracteres.';
export const AYUDA_FB_DESCRIPCION = 'Se usa solo si la parroquia transmite directo a Facebook. Hasta 1000 caracteres.';
