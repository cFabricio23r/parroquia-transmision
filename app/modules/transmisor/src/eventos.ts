// Lógica pura del transmisor (sin nada nativo), probada con jest.
// La clave nunca se escribe en consola: estas funciones solo la unen o la comparan.

export type Conexion = 'conectado' | 'reconectando' | 'cortado';

export type EventoEstado = {
  conexion: Conexion;
  mbps: number | null;
  mensaje: string | null;
  /** El motivo del nativo ('clave', 'preparar', 'agotado'…); null si no hay. Para decidir, no para mostrar. */
  motivo: string | null;
  /** Estado térmico del sistema al momento del evento (Tarea 9); null o ausente si no se sabe. */
  termico?: number | null;
};

/** Lo que manda Kotlin en «onEstado». `motivo` solo se usa con 'reconectando' y 'cortado'. */
export type EventoNativo = {
  conexion: string;
  motivo: string | null;
  kbps: number | null;
  termico?: number | null;
};

/** Estado del segundo destino (YouTube, Tarea 6). Lo manda Kotlin en «onYoutube» solo cuando cambia. */
export type EstadoYoutube = 'conectado' | 'reconectando' | 'rechazo' | 'perdido';

const ESTADOS_YOUTUBE: readonly EstadoYoutube[] = ['conectado', 'reconectando', 'rechazo', 'perdido'];

/** El estado de un evento «onYoutube» ({ estado }), o null si no es uno de los cuatro. */
export function normalizarYoutube(e: unknown): EstadoYoutube | null {
  if (typeof e !== 'object' || e === null) return null;
  const estado = (e as { estado?: unknown }).estado;
  return ESTADOS_YOUTUBE.find((x) => x === estado) ?? null;
}

export const MENSAJES = {
  reconectando: 'Se cortó la señal. Reconectando…',
  clave: 'Facebook no aceptó la clave. Revísala en Ajustes.',
  agotado: 'No se pudo recuperar la conexión. Revisa internet y vuelve a transmitir.',
  inicio: 'No se pudo conectar con Facebook. Revisa internet y, en Ajustes, el servidor y la clave.',
  servidor: 'El servidor no es válido. Revísalo en Ajustes.',
  preparar: 'No se pudo volver a preparar la cámara. Cierra la app y ábrela de nuevo.',
  sinRespuesta: 'Facebook no respondió. Revisa internet y vuelve a transmitir.',
  inseguro: 'No se puede transmitir de forma segura en este celular.',
  ocupado: 'La transmisión anterior todavía se está cerrando. Espera unos segundos y vuelve a intentar.',
  noInicia: 'No se pudo iniciar la transmisión.',
  desconocido: 'Se cortó la transmisión. Vuelve a transmitir.',
  servicio: 'No se pudo mantener la transmisión en segundo plano. No salgas de la app.',
} as const;

const POR_MOTIVO: Record<string, string> = {
  clave: MENSAJES.clave,
  agotado: MENSAJES.agotado,
  servidor: MENSAJES.servidor,
  inicio: MENSAJES.inicio,
  preparar: MENSAJES.preparar,
  sin_respuesta: MENSAJES.sinRespuesta,
};

/** Une servidor y clave con una sola barra. Recorta las puntas de los dos (como Ajustes). */
export function armarUrl(servidor: string, clave: string): string {
  const s = servidor.trim().replace(/\/+$/, '');
  const c = clave.trim();
  // El mensaje es fijo: nunca incluye los datos recibidos.
  if (s === '' || c === '') throw new Error('Faltan el servidor o la clave.');
  return `${s}/${c}`;
}

function aMbps(kbps: number | null): number | null {
  if (kbps === null || !Number.isFinite(kbps) || kbps < 0) return null;
  return Math.round(kbps / 100) / 10;
}

function aTermico(t: unknown): number | null {
  return typeof t === 'number' && Number.isInteger(t) && t >= 0 ? t : null;
}

export function aEventoEstado(n: EventoNativo): EventoEstado {
  const termico = aTermico(n.termico);
  if (n.conexion === 'conectado') return { conexion: 'conectado', mbps: aMbps(n.kbps), mensaje: null, motivo: null, termico };
  if (n.conexion === 'reconectando') {
    return { conexion: 'reconectando', mbps: null, mensaje: MENSAJES.reconectando, motivo: n.motivo, termico };
  }
  const mensaje = (n.motivo !== null && POR_MOTIVO[n.motivo]) || MENSAJES.desconocido;
  return { conexion: 'cortado', mbps: null, mensaje, motivo: n.motivo, termico };
}

export type CodigoError = 'inseguro' | 'ocupado' | 'preparar' | 'otro';

/** Error de iniciar() con un mensaje en español listo para mostrar. */
export class ErrorTransmisor extends Error {
  readonly codigo: CodigoError;
  constructor(codigo: CodigoError, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorTransmisor';
    this.codigo = codigo;
  }
}

const POR_CODIGO: Record<string, [CodigoError, string]> = {
  ERR_REGISTRO_INSEGURO: ['inseguro', MENSAJES.inseguro],
  ERR_OCUPADO: ['ocupado', MENSAJES.ocupado],
  ERR_SIN_PREPARAR: ['preparar', MENSAJES.preparar],
};

/** Traduce un rechazo del nativo (o cualquier error) sin copiar su texto original. */
export function traducirError(e: unknown): ErrorTransmisor {
  if (e instanceof ErrorTransmisor) return e;
  const code = typeof e === 'object' && e !== null ? (e as { code?: unknown }).code : undefined;
  const par = typeof code === 'string' ? POR_CODIGO[code] : undefined;
  return par ? new ErrorTransmisor(par[0], par[1]) : new ErrorTransmisor('otro', MENSAJES.noInicia);
}

/** Corte por «no se pudo volver a preparar la cámara»: la pantalla vuelve a llamar a prepararVista(). */
export function pideVolverAPreparar(e: EventoEstado): boolean {
  return e.conexion === 'cortado' && e.motivo === 'preparar';
}
