// Reportes de transmisión: leer lo que mandó la app y armar los textos (puro: lo usan el servidor y el cliente).
// El jsonb viene de un celular: lo que no se entiende se descarta, y los textos se recortan.
import { fechaDiaMesCorta, hoyIso, MESES } from './fecha';

const MOTIVOS = ['despedida', 'ahora', 'conexion', 'corte', 'cerrada'] as const;
export type MotivoWeb = (typeof MOTIVOS)[number];

const GRUPO_DE_TIPO = {
  empezo: 'app',
  escena: 'escenas',
  rotulo: 'rotulos',
  titulo: 'titulos',
  transmision: 'app',
  corte: 'senal',
  facebook: 'app',
  youtube: 'app',
  calor: 'app',
  bateria: 'app',
  microfono: 'app',
  termino: 'app',
} as const;
export type TipoSucesoWeb = keyof typeof GRUPO_DE_TIPO;
export type GrupoSuceso = (typeof GRUPO_DE_TIPO)[TipoSucesoWeb];

export interface SucesoWeb {
  t: string;
  tipo: TipoSucesoWeb;
  texto: string | null;
  seg: number | null;
}

export interface ResumenWeb {
  duracionSeg: number | null;
  motivo: MotivoWeb | null;
  recortado: boolean;
  rotulos: { salieron: number | null; total: number | null };
  cortes: { cuantos: number | null; segundos: number | null };
  bateria: { inicio: number | null; fin: number | null; cargo: boolean | null };
  tempMax: number | null;
  mbps: { promedio: number | null; minimo: number | null };
}

export interface FilaReporte {
  id: string;
  empezo: string;
  termino: string;
  tipoNombre: string;
  transmitio: string | null;
  completo: boolean;
  resumen: ResumenWeb;
}
export interface DetalleReporte extends FilaReporte {
  sucesos: SucesoWeb[];
}

const MAX_SUCESOS = 400;
const MAX_TEXTO = 120;
const DIA_SEG = 24 * 3600;

const objeto = (v: unknown): Record<string, unknown> => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const entre = (v: unknown, min: number, max: number): number | null => (typeof v === 'number' && v >= min && v <= max ? v : null);
const entero = (v: unknown, max: number): number | null => {
  const n = entre(v, 0, max);
  return n === null ? null : Math.round(n);
};

export function leerResumen(v: unknown): ResumenWeb {
  const r = objeto(v);
  const rotulos = objeto(r.rotulos);
  const cortes = objeto(r.cortes);
  const bateria = objeto(r.bateria);
  const mbps = objeto(r.mbps);
  return {
    duracionSeg: entero(r.duracionSeg, DIA_SEG),
    motivo: MOTIVOS.find((m) => m === r.motivo) ?? null,
    recortado: r.recortado === true,
    rotulos: { salieron: entero(rotulos.salieron, 999), total: entero(rotulos.total, 999) },
    cortes: { cuantos: entero(cortes.cuantos, 9999), segundos: entero(cortes.segundos, DIA_SEG) },
    bateria: {
      inicio: entero(bateria.inicio, 100),
      fin: entero(bateria.fin, 100),
      cargo: typeof bateria.cargo === 'boolean' ? bateria.cargo : null,
    },
    tempMax: entre(r.tempMax, -50, 150),
    mbps: { promedio: entre(mbps.promedio, 0, 10_000), minimo: entre(mbps.minimo, 0, 10_000) },
  };
}

export function leerSucesos(v: unknown): SucesoWeb[] {
  if (!Array.isArray(v)) return [];
  const salen: SucesoWeb[] = [];
  for (const x of v.slice(0, MAX_SUCESOS)) {
    const s = objeto(x);
    const cuando = typeof s.t === 'string' ? new Date(s.t) : null;
    if (cuando === null || Number.isNaN(cuando.getTime())) continue;
    if (typeof s.tipo !== 'string' || !Object.prototype.hasOwnProperty.call(GRUPO_DE_TIPO, s.tipo)) continue;
    salen.push({
      t: cuando.toISOString(),
      tipo: s.tipo as TipoSucesoWeb,
      texto: typeof s.texto === 'string' && s.texto !== '' ? s.texto.slice(0, MAX_TEXTO) : null,
      seg: entero(s.seg, DIA_SEG),
    });
  }
  return salen;
}

export const grupoDe = (tipo: TipoSucesoWeb): GrupoSuceso => GRUPO_DE_TIPO[tipo];

// ---- Mes ----

const RE_MES = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** 'AAAA-MM' de El Salvador; lo que no es un mes, o uno que no llegó, es el actual. */
export function leerMes(v: unknown, ahora: Date, tope?: string): string {
  const actual = hoyIso(ahora).slice(0, 7);
  return typeof v === 'string' && RE_MES.test(v) && (v <= actual || (tope !== undefined && v <= tope)) ? v : actual;
}

/** «Noviembre de 2026» → «noviembre de 2026», para ir dentro de una frase. */
export const enFrase = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export function mesVecino(mes: string, paso: 1 | -1): string {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + paso, 1)).toISOString().slice(0, 7);
}

/** El Salvador es siempre UTC-6: el mes empieza a las 06:00 UTC del día 1. */
export function limitesDeMes(mes: string): { desde: string; hasta: string } {
  const inicio = (m: string) => `${m}-01T06:00:00.000Z`;
  return { desde: inicio(mes), hasta: inicio(mesVecino(mes, 1)) };
}

/** «Noviembre de 2026». */
export function textoMes(mes: string): string {
  const [a, m] = mes.split('-');
  const nombre = MESES[Number(m) - 1] ?? '';
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} de ${a}`;
}

/** El mes de El Salvador de un momento; null si no es una fecha. */
export const mesDe = (iso: string): string | null => (Number.isNaN(Date.parse(iso)) ? null : hoyIso(new Date(iso)).slice(0, 7));

// ---- Textos ----

const dos = (n: number) => String(n).padStart(2, '0');

/** «1:12:40», «0:42:10». */
export function textoDuracion(seg: number | null): string {
  if (seg === null) return '—';
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  return `${h}:${dos(m)}:${dos(seg % 60)}`;
}

/** «7 s», «2 min», «2 min 5 s». */
export function textoSegundos(seg: number): string {
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return m === 0 ? `${s} s` : s === 0 ? `${m} min` : `${m} min ${s} s`;
}

const sePerdio = (r: ResumenWeb) => r.motivo === 'conexion' || r.motivo === 'corte';

export function textoSenal(r: ResumenWeb): string {
  if (sePerdio(r)) return 'Se perdió';
  const n = r.cortes.cuantos;
  if (n === null) return '—';
  return n === 0 ? 'Sin cortes' : n === 1 ? '1 corte' : `${n} cortes`;
}

/** Lo chico debajo de la señal: cuánto duraron los cortes o, si se perdió, cuántos hubo. */
export function notaSenal(r: ResumenWeb): string | null {
  const { cuantos, segundos } = r.cortes;
  if (!cuantos) return null;
  if (sePerdio(r)) return cuantos === 1 ? '1 corte' : `${cuantos} cortes`;
  return segundos ? `${textoSegundos(segundos)} en total` : null;
}

export const tuvoCortes = (r: ResumenWeb): boolean => sePerdio(r) || (r.cortes.cuantos ?? 0) > 0;

export function textoRotulos(r: ResumenWeb): string {
  const { salieron, total } = r.rotulos;
  if (salieron === null) return '—';
  return total === null || salieron > total ? String(salieron) : `${salieron} de ${total}`;
}

export function textoBateria(r: ResumenWeb): string {
  const { inicio, fin } = r.bateria;
  return inicio === null || fin === null ? '—' : `${inicio} → ${fin} %`;
}

const FORMATO_HORA = new Intl.DateTimeFormat('es', {
  timeZone: 'America/El_Salvador',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function partesHora(iso: string): { h: number; m: number; s: number } | null {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return null;
  const partes = FORMATO_HORA.formatToParts(f);
  const v = (t: string) => Number(partes.find((p) => p.type === t)?.value ?? 0);
  return { h: v('hour') % 24, m: v('minute'), s: v('second') };
}

const meridiano = (h: number) => (h < 12 ? 'a. m.' : 'p. m.');

/** «9:04:31 a. m.», en hora de El Salvador. */
export function horaConSegundos(iso: string): string {
  const p = partesHora(iso);
  return p === null ? '—' : `${p.h % 12 || 12}:${dos(p.m)}:${dos(p.s)} ${meridiano(p.h)}`;
}

/** «9:04 a. m.», en hora de El Salvador. */
export function horaCorta(iso: string): string {
  const p = partesHora(iso);
  return p === null ? '—' : `${p.h % 12 || 12}:${dos(p.m)} ${meridiano(p.h)}`;
}

/** «8:58 a 10:10 a. m.», «11:30 a. m. a 12:10 p. m.», en hora de El Salvador. */
export function rangoHoras(desde: string, hasta: string): string {
  const [a, b] = [horaCorta(desde), horaCorta(hasta)];
  if (a === '—' || b === '—') return '—';
  return `${a.slice(-5) === b.slice(-5) ? a.slice(0, -6) : a} a ${b}`;
}

/** «29 nov · 9:00 a. m.», en hora de El Salvador. */
export const fechaHoraReporte = (iso: string): string => (Number.isNaN(Date.parse(iso)) ? '—' : `${fechaDiaMesCorta(iso)} · ${horaCorta(iso)}`);

/** «38,4 °C», «4,2 Mbps». */
export const textoMedida = (n: number | null, unidad: string): string => (n === null ? '—' : `${String(Math.round(n * 10) / 10).replace('.', ',')} ${unidad}`);

/** «6 h 05 min»; menos de una hora, «45 min». */
export function textoHoras(seg: number): string {
  const min = Math.round(seg / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${dos(min % 60)} min`;
}

/** Lo que duró: lo que midió la app o, si no se entiende, de hora a hora. */
export function duracionDe(f: FilaReporte): number | null {
  if (f.resumen.duracionSeg !== null) return f.resumen.duracionSeg;
  const seg = Math.round((Date.parse(f.termino) - Date.parse(f.empezo)) / 1000);
  return Number.isFinite(seg) && seg >= 0 ? seg : null;
}

export function totales(filas: FilaReporte[]): { cuantas: number; segundos: number; promedioSeg: number | null; conCortes: number } {
  const segundos = filas.reduce((n, f) => n + (duracionDe(f) ?? 0), 0);
  return {
    cuantas: filas.length,
    segundos,
    promedioSeg: filas.length === 0 ? null : Math.round(segundos / filas.length),
    conCortes: filas.filter((f) => tuvoCortes(f.resumen)).length,
  };
}

/** Lo que pasó, en palabras. El texto de la app se muestra tal cual, siempre como texto. */
export function fraseSuceso(s: SucesoWeb): string {
  const que = s.texto ?? '—';
  switch (s.tipo) {
    case 'empezo':
      return 'Empezó la transmisión';
    case 'escena':
      return `Escena: ${que}`;
    case 'rotulo':
      return `Rótulo: ${que}`;
    case 'titulo':
      return `Título: ${que}`;
    case 'transmision':
      return `Se cambió a ${que}`;
    case 'corte':
      return 'Se cortó la señal';
    case 'youtube':
      return `YouTube: ${que}`;
    case 'bateria':
      return `Batería baja: ${que}`;
    case 'microfono':
      return `Micrófono: ${que.charAt(0).toLowerCase()}${que.slice(1)}`;
    case 'termino':
      return s.texto === null ? 'Terminó la transmisión' : `Terminó la transmisión: ${s.texto}`;
    default:
      return que;
  }
}

/** Lo chico debajo de la frase: cuánto estuvo un rótulo o duró un corte. */
export function detalleSuceso(s: SucesoWeb): string | null {
  if (s.seg === null) return null;
  return s.tipo === 'rotulo' ? `Estuvo ${textoSegundos(s.seg)}` : s.tipo === 'corte' ? `Duró ${textoSegundos(s.seg)}` : null;
}
