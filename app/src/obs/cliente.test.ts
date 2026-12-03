// Pruebas del cliente de obs-websocket con un socket y un reloj falsos. Las contraseñas son falsas.
import { crearClienteObs, EstadoCliente, REINTENTOS_MS, SocketObs } from './cliente';
import { Conexion, OP, SUSCRIPCION } from './protocolo';

class SocketFalso implements SocketObs {
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onclose: ((e: { code?: number }) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  enviados: { op: number; d: Record<string, any> }[] = [];
  cerrado = false;
  constructor(public url: string) {}
  send(texto: string) {
    this.enviados.push(JSON.parse(texto));
  }
  close() {
    this.cerrado = true;
  }
  llega(op: number, d: object) {
    this.onmessage?.({ data: JSON.stringify({ op, d }) });
  }
  seCae(code = 1006) {
    this.onclose?.({ code });
  }
}

function armar() {
  const sockets: SocketFalso[] = [];
  let ahora = 0;
  let relojes: { en: number; f: () => void }[] = [];
  const cliente = crearClienteObs({
    crearSocket: (url) => {
      const s = new SocketFalso(url);
      sockets.push(s);
      return s;
    },
    sha: async (t) => 'H(' + t + ')',
    esperar: (ms, f) => {
      const r = { en: ahora + ms, f };
      relojes.push(r);
      return () => {
        relojes = relojes.filter((x) => x !== r);
      };
    },
  });
  const estados: EstadoCliente[] = [];
  cliente.alEstado((e) => estados.push(e));
  const eventos: [string, Record<string, unknown>][] = [];
  cliente.alEvento((t, d) => eventos.push([t, d]));
  /** Adelanta el reloj y dispara lo que venza, en orden. */
  const pasar = (ms: number) => {
    const hasta = ahora + ms;
    for (;;) {
      const r = relojes.filter((x) => x.en <= hasta).sort((a, b) => a.en - b.en)[0];
      if (!r) break;
      relojes = relojes.filter((x) => x !== r);
      ahora = r.en;
      r.f();
    }
    ahora = hasta;
  };
  return { cliente, sockets, estados, eventos, pasar, ultimo: () => sockets[sockets.length - 1], estado: () => estados[estados.length - 1] };
}
const tic = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};
const SIN_CLAVE: Conexion = { ip: '192.168.1.20', puerto: 4455, clave: null };
const CON_CLAVE: Conexion = { ip: '192.168.1.20', puerto: 4455, clave: 'CLAVE-FALSA' };

/** Deja al cliente conectado, sin contraseña. */
function conectado() {
  const t = armar();
  t.cliente.conectar(SIN_CLAVE);
  t.ultimo().llega(OP.hello, { rpcVersion: 1 });
  t.ultimo().llega(OP.identified, { negotiatedRpcVersion: 1 });
  return t;
}

describe('conectar', () => {
  it('sin contraseña: abre ws://IP:PUERTO, se identifica y queda conectado', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    expect(t.sockets).toHaveLength(1);
    expect(t.ultimo().url).toBe('ws://192.168.1.20:4455');
    expect(t.estado()).toEqual({ fase: 'conectando' });
    t.ultimo().llega(OP.hello, { rpcVersion: 1 });
    expect(t.ultimo().enviados).toEqual([{ op: OP.identify, d: { rpcVersion: 1, eventSubscriptions: SUSCRIPCION } }]);
    t.ultimo().llega(OP.identified, { negotiatedRpcVersion: 1 });
    expect(t.estado()).toEqual({ fase: 'conectado' });
  });
  it('con contraseña: manda la autenticación calculada', async () => {
    const t = armar();
    t.cliente.conectar(CON_CLAVE);
    t.ultimo().llega(OP.hello, { rpcVersion: 1, authentication: { salt: 'sal', challenge: 'reto' } });
    await tic();
    expect(t.ultimo().enviados).toEqual([{ op: OP.identify, d: { rpcVersion: 1, authentication: 'H(H(CLAVE-FALSAsal)reto)', eventSubscriptions: SUSCRIPCION } }]);
  });
  it('con contraseña guardada pero OBS no la pide: se identifica sin ella', () => {
    const t = armar();
    t.cliente.conectar(CON_CLAVE);
    t.ultimo().llega(OP.hello, { rpcVersion: 1 });
    expect(t.ultimo().enviados[0].d.authentication).toBeUndefined();
  });
  it('los avisos de OBS llegan una vez conectado', () => {
    const t = conectado();
    t.ultimo().llega(OP.event, { eventType: 'CurrentProgramSceneChanged', eventData: { sceneName: 'Altar' } });
    expect(t.eventos).toEqual([['CurrentProgramSceneChanged', { sceneName: 'Altar' }]]);
  });
  it('un mensaje ilegible no rompe ni cierra', () => {
    const t = conectado();
    t.ultimo().onmessage?.({ data: '{' });
    t.ultimo().onmessage?.({ data: 42 });
    expect(t.estado()).toEqual({ fase: 'conectado' });
    expect(t.ultimo().cerrado).toBe(false);
  });
});

describe('errores que no se reintentan', () => {
  it('cierre 4009: contraseña equivocada', () => {
    const t = armar();
    t.cliente.conectar(CON_CLAVE);
    t.ultimo().seCae(4009);
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'clave', intento: 0 });
    t.pasar(60000);
    expect(t.sockets).toHaveLength(1);
  });
  it('OBS pide contraseña y no hay ninguna guardada', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    t.ultimo().llega(OP.hello, { rpcVersion: 1, authentication: { salt: 'sal', challenge: 'reto' } });
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'clave', intento: 0 });
    expect(t.ultimo().cerrado).toBe(true);
    expect(t.ultimo().enviados).toEqual([]);
    t.pasar(60000);
    expect(t.sockets).toHaveLength(1);
  });
  it('Hello sin rpcVersion 1: OBS muy viejo', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    t.ultimo().llega(OP.hello, {});
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'obs_viejo', intento: 0 });
    t.pasar(60000);
    expect(t.sockets).toHaveLength(1);
  });
  it('cierre 4010: OBS muy viejo', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    t.ultimo().seCae(4010);
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'obs_viejo', intento: 0 });
  });
});

describe('reintentos', () => {
  it('nunca abre: inalcanzable, y reintenta a los 1000, 2000 y 4000 ms', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    t.ultimo().seCae();
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'inalcanzable', intento: 1 });
    t.pasar(999);
    expect(t.sockets).toHaveLength(1);
    t.pasar(1);
    expect(t.sockets).toHaveLength(2);
    t.ultimo().seCae();
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'inalcanzable', intento: 2 });
    t.pasar(1999);
    expect(t.sockets).toHaveLength(2);
    t.pasar(1);
    expect(t.sockets).toHaveLength(3);
    t.ultimo().seCae();
    t.pasar(3999);
    expect(t.sockets).toHaveLength(3);
    t.pasar(1);
    expect(t.sockets).toHaveLength(4);
  });
  it('después del último escalón repite 15000 ms', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    for (const ms of REINTENTOS_MS) {
      t.ultimo().seCae();
      t.pasar(ms);
    }
    const antes = t.sockets.length;
    t.ultimo().seCae();
    t.pasar(14999);
    expect(t.sockets).toHaveLength(antes);
    t.pasar(1);
    expect(t.sockets).toHaveLength(antes + 1);
  });
  it('si el Hello no llega en 5 s, da el intento por perdido y cierra ese socket', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    t.pasar(5000);
    expect(t.sockets[0].cerrado).toBe(true);
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'inalcanzable', intento: 1 });
    t.sockets[0].seCae(); // el cierre tardío del socket viejo no cuenta dos veces
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'inalcanzable', intento: 1 });
  });
  it('un error del socket cuenta como caída aunque no llegue el cierre', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    t.ultimo().onerror?.({ message: 'x' });
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'inalcanzable', intento: 1 });
    t.sockets[0].seCae();
    expect(t.estados.filter((e) => e.fase === 'sin_conexion')).toHaveLength(1);
  });
  it('se cae conectado: cortada, rechaza lo pendiente, reconecta y vuelve a conectado', async () => {
    const t = conectado();
    const p = t.cliente.pedir('GetSceneList');
    const visto = p.then(
      () => 'resolvió',
      (e: Error) => e.message,
    );
    t.ultimo().seCae();
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'cortada', intento: 1 });
    await expect(visto).resolves.toBe('sin_conexion');
    t.pasar(1000);
    expect(t.sockets).toHaveLength(2);
    expect(t.estado()).toEqual({ fase: 'conectando' });
    t.ultimo().llega(OP.hello, { rpcVersion: 1 });
    t.ultimo().llega(OP.identified, {});
    expect(t.estado()).toEqual({ fase: 'conectado' });
    // La cuenta de intentos vuelve a empezar.
    t.ultimo().seCae();
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'cortada', intento: 1 });
  });
  it('después de haber conectado, los reintentos que no encuentran a OBS siguen siendo «cortada»', () => {
    const t = conectado();
    t.ultimo().seCae();
    t.pasar(1000);
    t.ultimo().seCae();
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'cortada', intento: 2 });
    // Una conexión nueva empieza de cero.
    t.cliente.conectar(SIN_CLAVE);
    t.ultimo().seCae();
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'inalcanzable', intento: 1 });
  });
  it('si llega el Hello pero nunca el Identified, a los 5 s da el intento por perdido', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    t.pasar(3000);
    t.ultimo().llega(OP.hello, { rpcVersion: 1 });
    t.pasar(1999);
    expect(t.estado()).toEqual({ fase: 'conectando' });
    t.pasar(1);
    expect(t.estado().fase).toBe('sin_conexion');
    expect(t.sockets[0].cerrado).toBe(true);
  });
  it('cerrar() cancela el reintento pendiente y no avisa más', () => {
    const t = armar();
    t.cliente.conectar(SIN_CLAVE);
    t.ultimo().seCae();
    const cuantos = t.estados.length;
    t.cliente.cerrar();
    t.pasar(60000);
    expect(t.sockets).toHaveLength(1);
    expect(t.estados).toHaveLength(cuantos);
  });
  it('cerrar() conectado cierra el socket y no reconecta', () => {
    const t = conectado();
    t.cliente.cerrar();
    expect(t.ultimo().cerrado).toBe(true);
    t.ultimo().seCae(1000);
    t.pasar(60000);
    expect(t.sockets).toHaveLength(1);
  });
  it('conectar() de nuevo deja el socket anterior y empieza de cero', () => {
    const t = conectado();
    t.cliente.conectar(CON_CLAVE);
    expect(t.sockets[0].cerrado).toBe(true);
    expect(t.sockets).toHaveLength(2);
    t.sockets[0].seCae();
    expect(t.estado()).toEqual({ fase: 'conectando' });
  });
});

describe('pedir', () => {
  it('resuelve con responseData', async () => {
    const t = conectado();
    const p = t.cliente.pedir('SetCurrentProgramScene', { sceneName: 'Altar' });
    const m = t.ultimo().enviados[1];
    expect(m).toEqual({ op: OP.request, d: { requestType: 'SetCurrentProgramScene', requestId: m.d.requestId, requestData: { sceneName: 'Altar' } } });
    t.ultimo().llega(OP.response, { requestId: m.d.requestId, requestStatus: { result: true, code: 100 }, responseData: { a: 1 } });
    await expect(p).resolves.toEqual({ a: 1 });
  });
  it('cada pedido lleva un id distinto y recibe su respuesta', async () => {
    const t = conectado();
    const a = t.cliente.pedir('GetSceneList');
    const b = t.cliente.pedir('GetStreamStatus');
    const [ma, mb] = t.ultimo().enviados.slice(1);
    expect(ma.d.requestId).not.toBe(mb.d.requestId);
    t.ultimo().llega(OP.response, { requestId: mb.d.requestId, requestStatus: { result: true }, responseData: { b: 2 } });
    t.ultimo().llega(OP.response, { requestId: ma.d.requestId, requestStatus: { result: true }, responseData: { a: 1 } });
    await expect(a).resolves.toEqual({ a: 1 });
    await expect(b).resolves.toEqual({ b: 2 });
  });
  it('rechaza si OBS responde mal', async () => {
    const t = conectado();
    const p = t.cliente.pedir('SetCurrentProgramScene', { sceneName: 'No existe' });
    t.ultimo().llega(OP.response, { requestId: t.ultimo().enviados[1].d.requestId, requestStatus: { result: false, code: 600, comment: 'No source was found' } });
    await expect(p).rejects.toThrow('No source was found');
  });
  it('rechaza a los 5 s sin respuesta', async () => {
    const t = conectado();
    const p = t.cliente.pedir('GetSceneList');
    const visto = p.then(
      () => 'resolvió',
      (e: Error) => e.message,
    );
    t.pasar(4999);
    await tic();
    t.pasar(1);
    await expect(visto).resolves.toBe('sin_respuesta');
    // Un OBS que no responde es una conexión muerta (PC dormida, router que la soltó sin cerrar): se da por caída.
    expect(t.estado()).toEqual({ fase: 'sin_conexion', fallo: 'cortada', intento: 1 });
    expect(t.sockets[0].cerrado).toBe(true);
    t.pasar(1000);
    expect(t.sockets).toHaveLength(2);
  });
  it('rechaza si no hay conexión', async () => {
    const t = armar();
    await expect(t.cliente.pedir('GetSceneList')).rejects.toThrow('sin_conexion');
    t.cliente.conectar(SIN_CLAVE);
    await expect(t.cliente.pedir('GetSceneList')).rejects.toThrow('sin_conexion');
    expect(t.ultimo().enviados).toEqual([]);
  });
  it('una respuesta a un pedido que ya no se espera se ignora', () => {
    const t = conectado();
    expect(() => t.ultimo().llega(OP.response, { requestId: 'nadie', requestStatus: { result: true } })).not.toThrow();
  });
});

describe('secreto', () => {
  it('la contraseña no aparece en ningún estado ni error', async () => {
    const t = armar();
    t.cliente.conectar(CON_CLAVE);
    t.ultimo().llega(OP.hello, { rpcVersion: 1, authentication: { salt: 'sal', challenge: 'reto' } });
    await tic();
    t.ultimo().seCae(4009);
    expect(JSON.stringify(t.estados)).not.toContain('CLAVE-FALSA');
  });
});
