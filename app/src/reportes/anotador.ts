// Arma el reporte de una transmisión (TypeScript puro). Cada función devuelve un EnCurso nuevo, o el mismo
// si no cambió nada: así se sabe cuándo hay que guardar.
// Todo sale de la hora, nunca del contador de segundos: en segundo plano los relojes de la app se detienen.
import type { EstadoYoutube } from '../../modules/transmisor/src/eventos';
import { ESCENAS } from '../componentes/TiraEscenas';
import type { EstadoTransmision, Evento } from '../estado/transmision';
import type { Medida } from '../registro/registro';
import { recortar, SIN_TIPO, type PanelVisto } from './panel';
import type { EnCurso, Motivo, Reporte, Suceso } from './tipos';

export const MAX_SUCESOS = 300;
export const MAX_BYTES = 48 * 1024;
const DIA_MS = 24 * 3600 * 1000;
const BATERIA_BAJA = 20;
const CALOR = 2;

const TEXTO_MOTIVO: Record<Motivo, string> = {
  despedida: 'con despedida',
  ahora: 'terminar ahora',
  conexion: 'se perdió la conexión',
  corte: 'se cortó',
  cerrada: 'la app se cerró',
};

const ms = (d: Date) => d.getTime();
const iso = (n: number) => new Date(n).toISOString();
const segundos = (desde: number, hasta: number) => Math.max(0, Math.round((hasta - desde) / 1000));
const numero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const redondo = (x: number) => Math.round(x * 100) / 100;

export function bytesUtf8(s: string): number {
  let n = 0;
  for (const c of s) {
    const p = c.codePointAt(0) as number;
    n += p < 0x80 ? 1 : p < 0x800 ? 2 : p < 0x10000 ? 3 : 4;
  }
  return n;
}

function anotar(c: EnCurso, s: Suceso): EnCurso {
  if (c.recortado) return c;
  const sucesos = [...c.sucesos, s];
  if (sucesos.length > MAX_SUCESOS || bytesUtf8(JSON.stringify(sucesos)) > MAX_BYTES) return { ...c, recortado: true };
  return { ...c, sucesos };
}

const nombreEscena = (id: string) => ESCENAS.find((e) => e.id === id)?.nombre ?? 'Otra escena';

export function empezar(d: {
  id: string;
  parroquiaId: string;
  usuarioId: string;
  transmitio: string | null;
  panel: PanelVisto | null;
  respaldo: boolean;
  ahora: Date;
}): EnCurso {
  const t = iso(ms(d.ahora));
  const nombre = recortar((d.transmitio ?? '').trim(), 80);
  const c: EnCurso = {
    id: d.id,
    parroquiaId: d.parroquiaId,
    usuarioId: d.usuarioId,
    transmitio: nombre === '' ? null : nombre,
    tipo: d.panel?.tipo ?? SIN_TIPO.tipo,
    tipoNombre: d.panel?.tipoNombre ?? SIN_TIPO.tipoNombre,
    totalRotulos: d.panel?.totalRotulos ?? null,
    empezo: t,
    ultimaHora: t,
    sucesos: [{ t, tipo: 'empezo' }],
    recortado: false,
    // Toda transmisión arranca en Inicio (orquestador.iniciar).
    escena: 'inicio',
    panel: d.panel,
    rotulo: null,
    rotulosVistos: [],
    corteDesde: null,
    cortes: { cuantos: 0, segundos: 0 },
    bateria: { inicio: null, fin: null, cargo: null, avisada: false },
    tempMax: null,
    calor: CALOR - 1,
    mbps: { suma: 0, cuantos: 0, minimo: null },
    silenciado: false,
  };
  return d.respaldo ? anotar(c, { t, tipo: 'facebook', texto: 'Se usó la clave de respaldo' }) : c;
}

/** Deja de verse el rótulo abierto: en `hasta`, o antes si se le había puesto tiempo. */
function cerrarRotulo(c: EnCurso, hasta: number): EnCurso {
  if (c.rotulo === null) return c;
  const r = c.rotulo;
  const fin = r.hasta > 0 ? Math.min(r.hasta, hasta) : hasta;
  return anotar({ ...c, rotulo: null }, { t: iso(r.desde), tipo: 'rotulo', texto: r.nombre, seg: segundos(r.desde, fin) });
}

function abrirRotulo(c: EnCurso, ahora: number): EnCurso {
  const p = c.panel;
  if (c.rotulo !== null || c.escena !== 'camara' || p === null || p.rotulo === null) return c;
  if (p.rotuloHasta > 0 && p.rotuloHasta <= ahora) return c;
  return {
    ...c,
    rotulo: { id: p.rotulo, nombre: p.rotuloNombre ?? 'Rótulo', desde: ahora, hasta: p.rotuloHasta },
    rotulosVistos: c.rotulosVistos.includes(p.rotulo) ? c.rotulosVistos : [...c.rotulosVistos, p.rotulo],
  };
}

/** Los rótulos con tiempo se cierran aunque el panel no avise. */
export function alReloj(c: EnCurso, ahora: Date): EnCurso {
  if (c.rotulo === null || c.rotulo.hasta === 0 || c.rotulo.hasta > ms(ahora)) return c;
  return { ...cerrarRotulo(c, ms(ahora)), ultimaHora: iso(ms(ahora)) };
}

function conCorte(c: EnCurso, hasta: number): EnCurso {
  if (c.corteDesde === null) return c;
  const seg = segundos(c.corteDesde, hasta);
  return anotar(
    { ...c, corteDesde: null, cortes: { ...c.cortes, segundos: c.cortes.segundos + seg } },
    { t: iso(c.corteDesde), tipo: 'corte', seg },
  );
}

export function alPaso(c: EnCurso, antes: EstadoTransmision, ev: Evento, despues: EstadoTransmision, ahora: Date): EnCurso {
  const t = ms(ahora);
  let n = c;
  if (antes.fase === 'en_vivo' && despues.fase === 'reconectando' && n.corteDesde === null) {
    n = { ...n, corteDesde: t, cortes: { ...n.cortes, cuantos: n.cortes.cuantos + 1 } };
  } else if (despues.fase === 'en_vivo' && ev.tipo !== 'seguir') {
    // Al «seguir» todavía no se sabe si la señal volvió: si no, enseguida llega 'reconectando'.
    n = conCorte(n, t);
  }
  const enAire = despues.fase === 'en_vivo' || despues.fase === 'reconectando' || despues.fase === 'terminando';
  if (enAire && despues.escena !== n.escena) {
    if (n.escena === 'camara') {
      n = cerrarRotulo(n, t);
      // Al volver no se da por visto: el panel avisa si lo puso otra vez.
      if (n.panel !== null) n = { ...n, panel: { ...n.panel, rotulo: null } };
    }
    n = anotar({ ...n, escena: despues.escena }, { t: iso(t), tipo: 'escena', texto: nombreEscena(despues.escena) });
    n = abrirRotulo(n, t);
  }
  return n === c ? c : { ...n, ultimaHora: iso(t) };
}

export function alPanel(c: EnCurso, p: PanelVisto, ahora: Date): EnCurso {
  const t = ms(ahora);
  let n = alReloj(c, ahora);
  const primero = n.panel === null;
  if (primero) n = { ...n, tipo: p.tipo, tipoNombre: p.tipoNombre, totalRotulos: p.totalRotulos };
  const antes = n.panel ?? p;
  n = { ...n, panel: p, ultimaHora: iso(t) };
  if (n.rotulo !== null) {
    if (n.rotulo.id !== p.rotulo) n = cerrarRotulo(n, t);
    else if (n.rotulo.hasta !== p.rotuloHasta) n = { ...n, rotulo: { ...n.rotulo, hasta: p.rotuloHasta } };
  }
  n = abrirRotulo(n, t);
  if (p.tipo !== antes.tipo) n = anotar(n, { t: iso(t), tipo: 'transmision', texto: p.tipoNombre });
  if (p.titulo !== antes.titulo) n = anotar(n, { t: iso(t), tipo: 'titulo', texto: p.titulo === null ? 'El de siempre' : recortar(p.titulo, 40) });
  return n;
}

export function alMedida(c: EnCurso, m: Medida, ahora: Date): EnCurso {
  const t = iso(ms(ahora));
  let n: EnCurso = { ...c, ultimaHora: t };
  if (numero(m.bateria)) {
    const pct = Math.round(m.bateria * 100);
    n = { ...n, bateria: { ...n.bateria, inicio: n.bateria.inicio ?? pct, fin: pct } };
    if (pct < BATERIA_BAJA && m.cargando !== true && !n.bateria.avisada) {
      n = anotar({ ...n, bateria: { ...n.bateria, avisada: true } }, { t, tipo: 'bateria', texto: `${pct} %` });
    }
  }
  if (typeof m.cargando === 'boolean') n = { ...n, bateria: { ...n.bateria, cargo: n.bateria.cargo === true || m.cargando } };
  if (numero(m.temperatura)) n = { ...n, tempMax: Math.max(n.tempMax ?? m.temperatura, m.temperatura) };
  if (numero(m.mbps)) {
    n = { ...n, mbps: { suma: n.mbps.suma + m.mbps, cuantos: n.mbps.cuantos + 1, minimo: Math.min(n.mbps.minimo ?? m.mbps, m.mbps) } };
  }
  if (numero(m.termico) && m.termico > n.calor) {
    n = anotar({ ...n, calor: m.termico }, { t, tipo: 'calor', texto: m.termico > CALOR ? 'El celular se calentó mucho' : 'El celular se calentó' });
  }
  return n;
}

export function alMicrofono(c: EnCurso, silenciado: boolean, ahora: Date): EnCurso {
  if (c.silenciado === silenciado) return c;
  const t = iso(ms(ahora));
  return anotar({ ...c, silenciado, ultimaHora: t }, { t, tipo: 'microfono', texto: silenciado ? 'Se silenció' : 'Se volvió a abrir' });
}

const TEXTO_YOUTUBE: Record<EstadoYoutube, string> = {
  conectado: 'En vivo',
  reconectando: 'Reconectando',
  rechazo: 'Rechazó la clave',
  perdido: 'Se perdió',
};

/** Un cambio de YouTube. Si es igual al último de YouTube anotado, no se repite. Nunca lleva la clave. */
export function alYoutubeReporte(c: EnCurso, e: EstadoYoutube, ahora: Date): EnCurso {
  const texto = TEXTO_YOUTUBE[e];
  let ultimo: Suceso | undefined;
  for (let i = c.sucesos.length - 1; i >= 0 && ultimo === undefined; i--) {
    if (c.sucesos[i].tipo === 'youtube') ultimo = c.sucesos[i];
  }
  if (ultimo?.texto === texto) return c;
  const t = iso(ms(ahora));
  return anotar({ ...c, ultimaHora: t }, { t, tipo: 'youtube', texto });
}

/** Cómo va a terminar, según los eventos: la fase sola no alcanza para saberlo. */
export function motivoDe(antes: EstadoTransmision, ev: Evento, despues: EstadoTransmision, anterior: Motivo | null): Motivo | null {
  const alAire = antes.fase === 'en_vivo' || antes.fase === 'reconectando';
  if (antes === despues) return anterior;
  switch (ev.tipo) {
    case 'terminar_con_gracias':
      return alAire ? 'despedida' : anterior;
    case 'terminar_ahora':
      return alAire || antes.fase === 'terminando' ? 'ahora' : anterior;
    case 'seguir':
      return null;
    case 'cortado':
      return alAire ? (ev.motivo === 'agotado' ? 'conexion' : 'corte') : anterior;
    default:
      return anterior;
  }
}

export function cerrar(c: EnCurso, motivo: Motivo, ahora: Date): Reporte {
  const inicio = Date.parse(c.empezo);
  // Si el reloj del celular cambió, la base rechazaría un fin antes del comienzo o más de 24 h después.
  const fin = Math.min(Math.max(ms(ahora), inicio), inicio + DIA_MS);
  let n = cerrarRotulo(c, fin);
  if (n.corteDesde !== null) n = anotar({ ...n, corteDesde: null }, { t: iso(n.corteDesde), tipo: 'corte' });
  const ordenados = [...n.sucesos].sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
  return {
    id: n.id,
    parroquiaId: n.parroquiaId,
    usuarioId: n.usuarioId,
    transmitio: n.transmitio,
    tipo: n.tipo,
    tipoNombre: n.tipoNombre,
    empezo: n.empezo,
    termino: iso(fin),
    completo: motivo !== 'cerrada',
    resumen: {
      duracionSeg: segundos(inicio, fin),
      motivo,
      recortado: n.recortado,
      rotulos: { salieron: n.rotulosVistos.length, total: n.totalRotulos },
      cortes: n.cortes,
      bateria: { inicio: n.bateria.inicio, fin: n.bateria.fin, cargo: n.bateria.cargo },
      tempMax: n.tempMax,
      mbps: { promedio: n.mbps.cuantos > 0 ? redondo(n.mbps.suma / n.mbps.cuantos) : null, minimo: n.mbps.minimo },
    },
    sucesos: [...ordenados, { t: iso(fin), tipo: 'termino', texto: TEXTO_MOTIVO[motivo] }],
  };
}
