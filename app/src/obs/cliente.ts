// El socket con OBS: conectar, identificarse, pedir, recibir avisos, reconectar y decir por qué
// no hay conexión. No sabe nada de escenas ni de pantallas. La contraseña es un secreto: no va a
// estados, errores ni logs.
import { autenticar, Conexion, identify, leer, pedido, RPC, Sha256 } from './protocolo';

/** clave: no coincide o falta. inalcanzable: OBS nunca respondió. obs_viejo: no habla el protocolo 5. cortada: se cayó. */
export type FalloConexion = 'clave' | 'inalcanzable' | 'obs_viejo' | 'cortada';
export type EstadoCliente = { fase: 'conectando' } | { fase: 'conectado' } | { fase: 'sin_conexion'; fallo: FalloConexion; intento: number };

/** Lo que se usa del WebSocket de React Native. */
export interface SocketObs {
  send(texto: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  onclose: ((e: { code?: number }) => void) | null;
  onerror: ((e: unknown) => void) | null;
}
export interface Dependencias {
  crearSocket: (url: string) => SocketObs;
  sha: Sha256;
  /** Devuelve cómo cancelar. */
  esperar: (ms: number, f: () => void) => () => void;
}
export interface ClienteObs {
  conectar(c: Conexion): void;
  /** No reconecta más. */
  cerrar(): void;
  /** Rechaza si no hay conexión ('sin_conexion'), si OBS responde mal o a los 5 s ('sin_respuesta'). */
  pedir(tipo: string, datos?: object): Promise<Record<string, unknown>>;
  alEstado(f: (e: EstadoCliente) => void): () => void;
  alEvento(f: (tipo: string, datos: Record<string, unknown>) => void): () => void;
}

/** Después del último escalón repite 15000. */
export const REINTENTOS_MS = [1000, 2000, 4000, 8000, 15000];
/** Desde que se abre el socket hasta el Identified. */
export const ESPERA_HELLO_MS = 5000;
export const ESPERA_PEDIDO_MS = 5000;
const CIERRE_CLAVE = 4009;
const CIERRE_RPC = 4010;

type Pendiente = { bien: (d: Record<string, unknown>) => void; mal: (e: Error) => void; cancelar: () => void };

export function crearClienteObs(d: Dependencias): ClienteObs {
  let conexion: Conexion | null = null;
  let socket: SocketObs | null = null;
  let huboHello = false;
  /** Conectó alguna vez desde el último conectar(): lo que venga después es una caída, no un OBS que no se encuentra. */
  let conectoAlgunaVez = false;
  let identificado = false;
  let intento = 0;
  let cancelarReintento: (() => void) | null = null;
  let cancelarHello: (() => void) | null = null;
  let cuenta = 0;
  const pendientes = new Map<string, Pendiente>();
  const oyentesEstado = new Set<(e: EstadoCliente) => void>();
  const oyentesEvento = new Set<(tipo: string, datos: Record<string, unknown>) => void>();

  const avisar = (e: EstadoCliente) => {
    for (const f of [...oyentesEstado]) f(e);
  };

  /** Deja el socket actual sin manejadores y lo cierra; rechaza lo que esperaba respuesta. */
  function soltar() {
    cancelarHello?.();
    cancelarHello = null;
    const s = socket;
    socket = null;
    identificado = false;
    if (s) {
      s.onopen = s.onmessage = s.onclose = s.onerror = null;
      try {
        s.close();
      } catch {
        // Ya estaba cerrado.
      }
    }
    for (const p of [...pendientes.values()]) {
      p.cancelar();
      p.mal(new Error('sin_conexion'));
    }
    pendientes.clear();
  }

  function fatal(fallo: FalloConexion) {
    soltar();
    avisar({ fase: 'sin_conexion', fallo, intento: 0 });
  }

  function caer(codigo: number | undefined) {
    if (codigo === CIERRE_CLAVE) return fatal('clave');
    if (codigo === CIERRE_RPC) return fatal('obs_viejo');
    const fallo: FalloConexion = huboHello || conectoAlgunaVez ? 'cortada' : 'inalcanzable';
    soltar();
    intento += 1;
    avisar({ fase: 'sin_conexion', fallo, intento });
    const ms = REINTENTOS_MS[Math.min(intento, REINTENTOS_MS.length) - 1];
    cancelarReintento = d.esperar(ms, () => {
      cancelarReintento = null;
      abrir();
    });
  }

  function abrir() {
    const c = conexion;
    if (!c) return;
    huboHello = false;
    identificado = false;
    avisar({ fase: 'conectando' });
    let s: SocketObs;
    try {
      s = d.crearSocket(`ws://${c.ip}:${c.puerto}`);
    } catch {
      caer(undefined);
      return;
    }
    socket = s;
    cancelarHello = d.esperar(ESPERA_HELLO_MS, () => {
      cancelarHello = null;
      if (socket === s) caer(undefined);
    });
    s.onopen = () => {};
    s.onerror = () => {
      if (socket === s) caer(undefined);
    };
    s.onclose = (e) => {
      if (socket === s) caer(e?.code);
    };
    s.onmessage = (e) => {
      if (socket !== s || typeof e?.data !== 'string') return;
      const m = leer(e.data);
      if (m.op === 'hello') {
        huboHello = true;
        if (m.rpc < RPC) return fatal('obs_viejo');
        if (!m.auth) return s.send(identify(undefined));
        if (c.clave === null) return fatal('clave');
        autenticar(c.clave, m.auth.salt, m.auth.challenge, d.sha).then(
          (auth) => {
            if (socket === s) s.send(identify(auth));
          },
          () => {
            if (socket === s) caer(undefined);
          },
        );
      } else if (m.op === 'identified') {
        identificado = true;
        conectoAlgunaVez = true;
        cancelarHello?.();
        cancelarHello = null;
        intento = 0;
        avisar({ fase: 'conectado' });
      } else if (m.op === 'evento') {
        if (identificado) for (const f of [...oyentesEvento]) f(m.tipo, m.datos);
      } else if (m.op === 'respuesta') {
        const p = pendientes.get(m.id);
        if (!p) return;
        pendientes.delete(m.id);
        p.cancelar();
        if (m.bien) p.bien(m.datos);
        else p.mal(new Error(m.comentario ?? 'rechazado'));
      }
    };
  }

  function detener() {
    cancelarReintento?.();
    cancelarReintento = null;
    soltar();
  }

  return {
    conectar(c) {
      detener();
      conectoAlgunaVez = false;
      conexion = c;
      intento = 0;
      abrir();
    },
    cerrar() {
      conexion = null;
      detener();
    },
    pedir(tipo, datos) {
      const s = socket;
      if (!s || !identificado) return Promise.reject(new Error('sin_conexion'));
      const id = String(++cuenta);
      return new Promise((bien, mal) => {
        const cancelar = d.esperar(ESPERA_PEDIDO_MS, () => {
          pendientes.delete(id);
          mal(new Error('sin_respuesta'));
          // Un OBS que no responde es una conexión muerta aunque el socket no haya cerrado: se da por caída.
          if (socket === s) caer(undefined);
        });
        pendientes.set(id, { bien, mal, cancelar });
        try {
          s.send(pedido(id, tipo, datos));
        } catch {
          pendientes.delete(id);
          cancelar();
          mal(new Error('sin_conexion'));
        }
      });
    },
    alEstado(f) {
      oyentesEstado.add(f);
      return () => {
        oyentesEstado.delete(f);
      };
    },
    alEvento(f) {
      oyentesEvento.add(f);
      return () => {
        oyentesEvento.delete(f);
      };
    },
  };
}
