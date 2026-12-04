// Pruebas del protocolo obs-websocket 5: QR, datos a mano, autenticación y mensajes.
// Las contraseñas son falsas, solo para pruebas.
import { autenticar, identify, leer, leerQr, OP, pedido, SUSCRIPCION, validarManual } from './protocolo';

describe('leerQr', () => {
  it('lee ip, puerto y contraseña, decodificando la contraseña', () => {
    expect(leerQr('obsws://192.168.1.20:4455/abc%2F%25%20x')).toEqual({ ip: '192.168.1.20', puerto: 4455, clave: 'abc/% x' });
  });
  it('sin contraseña deja clave en null', () => {
    expect(leerQr('obsws://192.168.1.20:4455')).toEqual({ ip: '192.168.1.20', puerto: 4455, clave: null });
    expect(leerQr('obsws://192.168.1.20:4455/')).toEqual({ ip: '192.168.1.20', puerto: 4455, clave: null });
  });
  it('quita espacios y saltos alrededor', () => {
    expect(leerQr('  obsws://10.0.0.5:4455/x\n')).toEqual({ ip: '10.0.0.5', puerto: 4455, clave: 'x' });
  });
  it('acepta un nombre de equipo en lugar de la ip', () => {
    expect(leerQr('obsws://pc-parroquia.local:4455/x')).toEqual({ ip: 'pc-parroquia.local', puerto: 4455, clave: 'x' });
  });
  it.each(['https://facebook.com', '', 'obsws://:4455/x', 'obsws://1.2.3.4:99999/x', 'obsws://1.2.3.4/x', 'obsws://1.2.3.4:0/x', 'obsws://1.2 3.4:4455/x'])(
    'rechaza %p',
    (t) => {
      expect(leerQr(t)).toBeNull();
    },
  );
  it('una contraseña mal codificada no rompe: se toma tal cual', () => {
    expect(leerQr('obsws://1.2.3.4:4455/100%')).toEqual({ ip: '1.2.3.4', puerto: 4455, clave: '100%' });
  });
});

describe('validarManual', () => {
  it('limpia la ip y deja la clave vacía en null', () => {
    expect(validarManual(' 192.168.1.20 ', '4455', '')).toEqual({ ip: '192.168.1.20', puerto: 4455, clave: null });
  });
  it('la contraseña se guarda tal cual, con sus espacios', () => {
    expect(validarManual('192.168.1.20', ' 4455 ', ' a b ')).toEqual({ ip: '192.168.1.20', puerto: 4455, clave: ' a b ' });
  });
  it.each(['0', '70000', 'abc', '', '44.5', '-1'])('puerto %p no vale', (p) => {
    expect(validarManual('192.168.1.20', p, '')).toEqual({ error: 'puerto' });
  });
  it.each(['hola mundo', '', '   ', 'ws://1.2.3.4', '1.2.3.4:4455', '1.2.3.4/x'])('ip %p no vale', (ip) => {
    expect(validarManual(ip, '4455', '')).toEqual({ error: 'ip' });
  });
});

describe('autenticar', () => {
  it('sigue la fórmula del protocolo', async () => {
    const sha = async (t: string) => 'H(' + t + ')';
    await expect(autenticar('clave', 'sal', 'reto', sha)).resolves.toBe('H(H(clavesal)reto)');
  });
});

describe('mensajes que salen', () => {
  it('la suscripción es General | Scenes | Transitions | Outputs', () => {
    expect(SUSCRIPCION).toBe(1 | 4 | 16 | 64);
  });
  it('identify sin autenticación', () => {
    expect(JSON.parse(identify(undefined))).toEqual({ op: OP.identify, d: { rpcVersion: 1, eventSubscriptions: SUSCRIPCION } });
  });
  it('identify con autenticación', () => {
    expect(JSON.parse(identify('XYZ'))).toEqual({ op: OP.identify, d: { rpcVersion: 1, authentication: 'XYZ', eventSubscriptions: SUSCRIPCION } });
  });
  it('pedido sin datos', () => {
    expect(JSON.parse(pedido('7', 'GetSceneList'))).toEqual({ op: OP.request, d: { requestType: 'GetSceneList', requestId: '7' } });
  });
  it('pedido con datos', () => {
    expect(JSON.parse(pedido('8', 'SetCurrentProgramScene', { sceneName: 'Altar' }))).toEqual({
      op: OP.request,
      d: { requestType: 'SetCurrentProgramScene', requestId: '8', requestData: { sceneName: 'Altar' } },
    });
  });
});

describe('leer', () => {
  it('Hello con autenticación', () => {
    const m = JSON.stringify({ op: 0, d: { obsWebSocketVersion: '5.5.0', rpcVersion: 1, authentication: { challenge: 'reto', salt: 'sal' } } });
    expect(leer(m)).toEqual({ op: 'hello', rpc: 1, auth: { salt: 'sal', challenge: 'reto' } });
  });
  it('Hello sin autenticación', () => {
    expect(leer(JSON.stringify({ op: 0, d: { rpcVersion: 1 } }))).toEqual({ op: 'hello', rpc: 1, auth: null });
  });
  it('Hello sin rpcVersion lo deja en 0', () => {
    expect(leer(JSON.stringify({ op: 0, d: {} }))).toEqual({ op: 'hello', rpc: 0, auth: null });
  });
  it('Identified', () => {
    expect(leer(JSON.stringify({ op: 2, d: { negotiatedRpcVersion: 1 } }))).toEqual({ op: 'identified' });
  });
  it('Event', () => {
    const m = JSON.stringify({ op: 5, d: { eventType: 'CurrentProgramSceneChanged', eventIntent: 4, eventData: { sceneName: 'Altar' } } });
    expect(leer(m)).toEqual({ op: 'evento', tipo: 'CurrentProgramSceneChanged', datos: { sceneName: 'Altar' } });
  });
  it('Event sin datos', () => {
    expect(leer(JSON.stringify({ op: 5, d: { eventType: 'X' } }))).toEqual({ op: 'evento', tipo: 'X', datos: {} });
  });
  it('RequestResponse bien', () => {
    const m = JSON.stringify({ op: 7, d: { requestType: 'GetStreamStatus', requestId: '3', requestStatus: { result: true, code: 100 }, responseData: { outputActive: true } } });
    expect(leer(m)).toEqual({ op: 'respuesta', id: '3', bien: true, datos: { outputActive: true }, comentario: null });
  });
  it('RequestResponse mal', () => {
    const m = JSON.stringify({ op: 7, d: { requestType: 'SetCurrentProgramScene', requestId: '4', requestStatus: { result: false, code: 600, comment: 'No source was found' } } });
    expect(leer(m)).toEqual({ op: 'respuesta', id: '4', bien: false, datos: {}, comentario: 'No source was found' });
  });
  it.each(['{', 'null', '', '[]', '42', '{"op":5}', '{"op":5,"d":{"eventType":7}}', '{"op":7,"d":{"requestStatus":{"result":true}}}', '{"op":99,"d":{}}'])(
    'no lanza con %p',
    (m) => {
      expect(leer(m)).toEqual({ op: 'otro' });
    },
  );
});
