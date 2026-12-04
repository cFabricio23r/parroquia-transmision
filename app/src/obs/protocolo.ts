// Protocolo obs-websocket 5 (el que trae OBS desde la versión 28), solo lo que usa el control:
// leer el QR de «Mostrar información de conexión», armar y leer mensajes, y la autenticación.
// Todo puro: sin socket y sin reloj. La contraseña es un secreto: nunca se escribe en logs.

export type Conexion = { ip: string; puerto: number; clave: string | null };

/** Nombre de equipo o IPv4: sin esquema, sin puerto, sin espacios. */
const EQUIPO = /^[A-Za-z0-9.-]+$/;

function leerPuerto(texto: string): number | null {
  if (!/^\d{1,5}$/.test(texto)) return null;
  const n = Number(texto);
  return n >= 1 && n <= 65535 ? n : null;
}

/** El QR de OBS: obsws://IP:PUERTO[/CONTRASEÑA], con la contraseña codificada como en una URL. */
export function leerQr(texto: string): Conexion | null {
  const m = /^obsws:\/\/([^/:\s]+):(\d+)(?:\/(.*))?$/.exec(texto.trim());
  if (!m || !EQUIPO.test(m[1])) return null;
  const puerto = leerPuerto(m[2]);
  if (puerto === null) return null;
  const cruda = m[3] ?? '';
  let clave = cruda;
  try {
    clave = decodeURIComponent(cruda);
  } catch {
    // Mal codificada: se toma tal cual. Si no es la de OBS, OBS la rechaza y se avisa.
  }
  return { ip: m[1], puerto, clave: clave === '' ? null : clave };
}

/** Los tres campos de «Escribir los datos a mano». La contraseña no se recorta: puede llevar espacios. */
export function validarManual(ip: string, puerto: string, clave: string): Conexion | { error: 'ip' | 'puerto' } {
  const equipo = ip.trim();
  if (!EQUIPO.test(equipo)) return { error: 'ip' };
  const p = leerPuerto(puerto.trim());
  if (p === null) return { error: 'puerto' };
  return { ip: equipo, puerto: p, clave: clave === '' ? null : clave };
}

/** SHA-256 del texto, en base64. */
export type Sha256 = (texto: string) => Promise<string>;

/** base64(sha256(base64(sha256(clave + salt)) + challenge)) */
export async function autenticar(clave: string, salt: string, challenge: string, sha: Sha256): Promise<string> {
  return sha((await sha(clave + salt)) + challenge);
}

export const OP = { hello: 0, identify: 1, identified: 2, event: 5, request: 6, response: 7 } as const;
/** General (CustomEvent: los rótulos del panel) | Scenes | Transitions | Outputs */
export const SUSCRIPCION = (1 << 0) | (1 << 2) | (1 << 4) | (1 << 6);
export const RPC = 1;

export function identify(auth: string | undefined): string {
  return JSON.stringify({ op: OP.identify, d: { rpcVersion: RPC, ...(auth === undefined ? {} : { authentication: auth }), eventSubscriptions: SUSCRIPCION } });
}

export function pedido(id: string, tipo: string, datos?: object): string {
  return JSON.stringify({ op: OP.request, d: { requestType: tipo, requestId: id, ...(datos === undefined ? {} : { requestData: datos }) } });
}

export type Entrante =
  | { op: 'hello'; rpc: number; auth: { salt: string; challenge: string } | null }
  | { op: 'identified' }
  | { op: 'evento'; tipo: string; datos: Record<string, unknown> }
  | { op: 'respuesta'; id: string; bien: boolean; datos: Record<string, unknown>; comentario: string | null }
  | { op: 'otro' };

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const OTRO: Entrante = { op: 'otro' };

/** Nunca lanza: lo que no se entiende es { op: 'otro' }. */
export function leer(mensaje: string): Entrante {
  let crudo: unknown;
  try {
    crudo = JSON.parse(mensaje);
  } catch {
    return OTRO;
  }
  if (!esObjeto(crudo) || !esObjeto(crudo.d)) return OTRO;
  const d = crudo.d;
  switch (crudo.op) {
    case OP.hello: {
      const a = d.authentication;
      const auth = esObjeto(a) && typeof a.salt === 'string' && typeof a.challenge === 'string' ? { salt: a.salt, challenge: a.challenge } : null;
      return { op: 'hello', rpc: typeof d.rpcVersion === 'number' ? d.rpcVersion : 0, auth };
    }
    case OP.identified:
      return { op: 'identified' };
    case OP.event:
      if (typeof d.eventType !== 'string') return OTRO;
      return { op: 'evento', tipo: d.eventType, datos: esObjeto(d.eventData) ? d.eventData : {} };
    case OP.response: {
      const s = d.requestStatus;
      if (typeof d.requestId !== 'string' || !esObjeto(s) || typeof s.result !== 'boolean') return OTRO;
      return { op: 'respuesta', id: d.requestId, bien: s.result, datos: esObjeto(d.responseData) ? d.responseData : {}, comentario: typeof s.comment === 'string' ? s.comment : null };
    }
    default:
      return OTRO;
  }
}
