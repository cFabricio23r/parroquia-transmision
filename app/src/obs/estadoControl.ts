// El estado del control de OBS, puro: qué escenas hay, cuál está al aire, cuál se pidió, qué
// transición se usa y si OBS está transmitiendo. Sale de las respuestas y los avisos de OBS: la
// app no asume nombres ni cantidades. Nunca lanza: un dato con forma rara se ignora.

/** numero: posición en la lista de OBS, desde 1. */
export type EscenaObs = { nombre: string; numero: number };
export type TransicionObs = { nombre: string; fija: boolean };
export type TransicionActual = { nombre: string; fija: boolean; duracionMs: number | null };
export type EstadoControl = {
  cargado: boolean;
  escenas: EscenaObs[];
  alAire: string | null;
  /** Escena pedida, mientras cambia. */
  pasandoA: string | null;
  transiciones: TransicionObs[];
  transicion: TransicionActual | null;
  /** tiempo: "00:42:15" */
  transmision: { activa: boolean; tiempo: string | null };
};
export const INICIAL: EstadoControl = {
  cargado: false,
  escenas: [],
  alAire: null,
  pasandoA: null,
  transiciones: [],
  transicion: null,
  transmision: { activa: false, tiempo: null },
};
export type Accion =
  /** Las cuatro respuestas de la carga: GetSceneList, GetSceneTransitionList, GetCurrentSceneTransition, GetStreamStatus. */
  | { tipo: 'cargado'; escenas: unknown; transiciones: unknown; transicion: unknown; transmision: unknown }
  | { tipo: 'evento'; nombre: string; datos: Record<string, unknown> }
  /** Respuesta de GetStreamStatus (el reloj). */
  | { tipo: 'transmision'; transmision: unknown }
  /** Respuesta de GetCurrentSceneTransition. */
  | { tipo: 'transicion_actual'; transicion: unknown }
  | { tipo: 'pedir_escena'; nombre: string }
  | { tipo: 'pausa_vencida' }
  | { tipo: 'desconectado' };

/** Tope de la pausa si el aviso de OBS no llega. */
export const PAUSA_MAXIMA_MS = 8000;
export const DURACION = { minMs: 100, maxMs: 5000, pasoMs: 100 } as const;

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Se asume que OBS da las escenas de abajo hacia arriba (no verificado: el protocolo no lo dice);
 * se invierten para verlas como en OBS.
 */
function leerEscenas(lista: unknown): EscenaObs[] | null {
  if (!Array.isArray(lista)) return null;
  const nombres: string[] = [];
  for (const e of lista) if (esObjeto(e) && typeof e.sceneName === 'string' && !nombres.includes(e.sceneName)) nombres.push(e.sceneName);
  return nombres.reverse().map((nombre, i) => ({ nombre, numero: i + 1 }));
}
function leerTransiciones(lista: unknown): TransicionObs[] {
  if (!Array.isArray(lista)) return [];
  const r: TransicionObs[] = [];
  for (const t of lista) if (esObjeto(t) && typeof t.transitionName === 'string') r.push({ nombre: t.transitionName, fija: t.transitionFixed === true });
  return r;
}
function leerTransicion(t: unknown): TransicionActual | null {
  if (!esObjeto(t) || typeof t.transitionName !== 'string') return null;
  const fija = t.transitionFixed === true;
  return { nombre: t.transitionName, fija, duracionMs: !fija && typeof t.transitionDuration === 'number' ? t.transitionDuration : null };
}
function leerTransmision(t: unknown): EstadoControl['transmision'] | null {
  if (!esObjeto(t) || typeof t.outputActive !== 'boolean') return null;
  if (!t.outputActive) return { activa: false, tiempo: null };
  const m = typeof t.outputTimecode === 'string' ? /^\d{2,}:\d{2}:\d{2}/.exec(t.outputTimecode) : null;
  return { activa: true, tiempo: m ? m[0] : null };
}
const esta = (escenas: EscenaObs[], nombre: string | null) => nombre !== null && escenas.some((e) => e.nombre === nombre);

function alEvento(e: EstadoControl, nombre: string, datos: Record<string, unknown>): EstadoControl {
  switch (nombre) {
    case 'CurrentProgramSceneChanged':
      return typeof datos.sceneName === 'string' ? { ...e, alAire: datos.sceneName, pasandoA: null } : e;
    case 'SceneListChanged': {
      const escenas = leerEscenas(datos.scenes);
      if (!escenas) return e;
      return { ...e, escenas, alAire: esta(escenas, e.alAire) ? e.alAire : null, pasandoA: esta(escenas, e.pasandoA) ? e.pasandoA : null };
    }
    case 'SceneTransitionEnded':
      return e.pasandoA === null ? e : { ...e, pasandoA: null };
    case 'CurrentSceneTransitionChanged': {
      if (typeof datos.transitionName !== 'string') return e;
      const fija = e.transiciones.find((t) => t.nombre === datos.transitionName)?.fija ?? false;
      return { ...e, transicion: { nombre: datos.transitionName, fija, duracionMs: fija ? null : (e.transicion?.duracionMs ?? null) } };
    }
    case 'CurrentSceneTransitionDurationChanged':
      return e.transicion && typeof datos.transitionDuration === 'number' ? { ...e, transicion: { ...e.transicion, duracionMs: datos.transitionDuration } } : e;
    case 'StreamStateChanged':
      if (typeof datos.outputActive !== 'boolean') return e;
      return { ...e, transmision: { activa: datos.outputActive, tiempo: datos.outputActive && e.transmision.activa ? e.transmision.tiempo : null } };
    default:
      // SceneTransitionStarted incluido: la escena pedida ya se sabe, y de un cambio hecho en la PC avisa CurrentProgramSceneChanged.
      return e;
  }
}

export function reducir(e: EstadoControl, a: Accion): EstadoControl {
  switch (a.tipo) {
    case 'cargado': {
      const lista = esObjeto(a.escenas) ? a.escenas : {};
      const escenas = leerEscenas(lista.scenes) ?? [];
      const alAire = typeof lista.currentProgramSceneName === 'string' && esta(escenas, lista.currentProgramSceneName) ? lista.currentProgramSceneName : null;
      return {
        cargado: true,
        escenas,
        alAire,
        pasandoA: null,
        transiciones: leerTransiciones(esObjeto(a.transiciones) ? a.transiciones.transitions : null),
        transicion: leerTransicion(a.transicion),
        transmision: leerTransmision(a.transmision) ?? INICIAL.transmision,
      };
    }
    case 'evento':
      return e.cargado ? alEvento(e, a.nombre, a.datos) : e;
    case 'transmision': {
      const transmision = leerTransmision(a.transmision);
      return e.cargado && transmision ? { ...e, transmision } : e;
    }
    case 'transicion_actual': {
      const transicion = leerTransicion(a.transicion);
      return e.cargado && transicion ? { ...e, transicion } : e;
    }
    case 'pedir_escena':
      if (!e.cargado || enPausa(e) || a.nombre === e.alAire || !esta(e.escenas, a.nombre)) return e;
      return { ...e, pasandoA: a.nombre };
    case 'pausa_vencida':
      return e.pasandoA === null ? e : { ...e, pasandoA: null };
    case 'desconectado':
      return INICIAL;
  }
}

export function enPausa(e: EstadoControl): boolean {
  return e.pasandoA !== null;
}

/** El paso siguiente o anterior de la duración, dentro de los topes. */
export function cambiarDuracion(actualMs: number, sentido: 1 | -1): number {
  const { minMs, maxMs, pasoMs } = DURACION;
  const nuevo = sentido === 1 ? Math.floor(actualMs / pasoMs) * pasoMs + pasoMs : Math.ceil(actualMs / pasoMs) * pasoMs - pasoMs;
  return Math.min(maxMs, Math.max(minMs, nuevo));
}

/** 700 → "0.7 s" */
export function textoDuracion(ms: number): string {
  return (ms / 1000).toFixed(1) + ' s';
}
