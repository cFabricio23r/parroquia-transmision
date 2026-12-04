// Pruebas del hook del control de OBS con un cliente falso: carga, pausa, reloj y segundo plano.
import { act } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { createRoot } from 'test-renderer';

import type { ClienteObs, EstadoCliente } from './cliente';
import { PAUSA_MAXIMA_MS } from './estadoControl';
import type { Conexion } from './protocolo';
import { HOLA_MS, PANEL_AUSENTE_MS, ROTULOS_INICIAL } from './rotulosPanel';
import { usarControlObs } from './usarControlObs';

jest.mock('expo-crypto', () => ({ digestStringAsync: jest.fn(), CryptoDigestAlgorithm: { SHA256: 'SHA-256' }, CryptoEncoding: { BASE64: 'base64' } }));

const CONEXION: Conexion = { ip: '192.168.1.20', puerto: 4455, clave: null };
const RESPUESTAS: Record<string, Record<string, unknown>> = {
  GetSceneList: { currentProgramSceneName: 'Altar', scenes: [{ sceneName: 'Coro' }, { sceneName: 'Ambón' }, { sceneName: 'Altar' }] },
  GetSceneTransitionList: { transitions: [{ transitionName: 'Corte', transitionFixed: true }, { transitionName: 'Fundido', transitionFixed: false }] },
  GetCurrentSceneTransition: { transitionName: 'Fundido', transitionFixed: false, transitionDuration: 700 },
  GetStreamStatus: { outputActive: true, outputTimecode: '00:42:15.000' },
};

function clienteFalso() {
  let alEstado: ((e: EstadoCliente) => void) | null = null;
  let alEvento: ((t: string, d: Record<string, unknown>) => void) | null = null;
  const pedidos: { tipo: string; datos?: object }[] = [];
  const conexiones: Conexion[] = [];
  let cierres = 0;
  const respuestas = { ...RESPUESTAS };
  const fallan = new Set<string>();
  const cliente: ClienteObs = {
    conectar: (c) => {
      conexiones.push(c);
      alEstado?.({ fase: 'conectando' });
    },
    cerrar: () => {
      cierres += 1;
    },
    pedir: async (tipo, datos) => {
      pedidos.push({ tipo, datos });
      if (fallan.has(tipo)) throw new Error('sin_respuesta');
      return respuestas[tipo] ?? {};
    },
    alEstado: (f) => {
      alEstado = f;
      return () => {
        alEstado = null;
      };
    },
    alEvento: (f) => {
      alEvento = f;
      return () => {
        alEvento = null;
      };
    },
  };
  return {
    cliente,
    pedidos,
    conexiones,
    respuestas,
    fallan,
    cierres: () => cierres,
    estado: (e: EstadoCliente) => alEstado?.(e),
    evento: (t: string, d: Record<string, unknown>) => alEvento?.(t, d),
    de: (tipo: string) => pedidos.filter((p) => p.tipo === tipo),
  };
}

let alAppState: ((s: AppStateStatus) => void) | null = null;
beforeEach(() => {
  jest.useFakeTimers();
  alAppState = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, f: (s: AppStateStatus) => void) => {
    alAppState = f;
    return { remove: () => (alAppState = null) };
  }) as never);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function montar(conexion: Conexion | null = CONEXION) {
  const f = clienteFalso();
  let visto!: ReturnType<typeof usarControlObs>;
  function Prueba({ c }: { c: Conexion | null }) {
    visto = usarControlObs(c, 'ciudad-arce', () => f.cliente);
    return null;
  }
  const raiz = createRoot();
  await act(async () => {
    raiz.render(<Prueba c={conexion} />);
  });
  const conectar = async () => {
    await act(async () => {
      f.estado({ fase: 'conectado' });
    });
  };
  return { f, raiz, conectar, v: () => visto, cambiar: (c: Conexion | null) => act(async () => raiz.render(<Prueba c={c} />)) };
}

describe('usarControlObs', () => {
  it('sin conexión guardada no conecta', async () => {
    const t = await montar(null);
    expect(t.v().cliente).toBeNull();
    expect(t.f.conexiones).toEqual([]);
    expect(t.v().control.cargado).toBe(false);
  });
  it('conecta al montar y carga todo al quedar conectado', async () => {
    const t = await montar();
    expect(t.f.conexiones).toEqual([CONEXION]);
    expect(t.v().cliente).toEqual({ fase: 'conectando' });
    await t.conectar();
    expect(t.f.pedidos.map((p) => p.tipo).filter((x) => x !== 'BroadcastCustomEvent').sort()).toEqual(['GetCurrentSceneTransition', 'GetSceneList', 'GetSceneTransitionList', 'GetStreamStatus']);
    expect(t.v().cliente).toEqual({ fase: 'conectado' });
    expect(t.v().control.cargado).toBe(true);
    expect(t.v().control.alAire).toBe('Altar');
    expect(t.v().control.escenas.map((e) => e.nombre)).toEqual(['Altar', 'Ambón', 'Coro']);
    expect(t.v().control.transmision).toEqual({ activa: true, tiempo: '00:42:15' });
  });
  it('pasarEscena manda un solo pedido aunque se llame dos veces', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => {
      t.v().pasarEscena('Coro');
      t.v().pasarEscena('Ambón');
    });
    expect(t.f.de('SetCurrentProgramScene')).toEqual([{ tipo: 'SetCurrentProgramScene', datos: { sceneName: 'Coro' } }]);
    expect(t.v().control.pasandoA).toBe('Coro');
  });
  it('pasarEscena a la que ya está al aire no manda nada', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.v().pasarEscena('Altar'));
    expect(t.f.de('SetCurrentProgramScene')).toEqual([]);
  });
  it('el aviso de OBS levanta la pausa y deja la escena al aire', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.v().pasarEscena('Coro'));
    await act(async () => t.f.evento('CurrentProgramSceneChanged', { sceneName: 'Coro' }));
    expect(t.v().control.pasandoA).toBeNull();
    expect(t.v().control.alAire).toBe('Coro');
  });
  it('si el aviso no llega, la pausa se levanta sola al tope', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.v().pasarEscena('Coro'));
    await act(async () => {
      jest.advanceTimersByTime(PAUSA_MAXIMA_MS - 1);
    });
    expect(t.v().control.pasandoA).toBe('Coro');
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(t.v().control.pasandoA).toBeNull();
    expect(t.v().control.alAire).toBe('Altar');
  });
  it('el tope de un cambio viejo no corta la pausa de uno nuevo', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.v().pasarEscena('Coro'));
    await act(async () => {
      jest.advanceTimersByTime(PAUSA_MAXIMA_MS - 1000);
      t.f.evento('CurrentProgramSceneChanged', { sceneName: 'Coro' });
    });
    await act(async () => t.v().pasarEscena('Ambón'));
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(t.v().control.pasandoA).toBe('Ambón');
  });
  it('si OBS rechaza el cambio, la pausa se levanta enseguida', async () => {
    const t = await montar();
    await t.conectar();
    t.f.fallan.add('SetCurrentProgramScene');
    await act(async () => t.v().pasarEscena('Coro'));
    expect(t.v().control.pasandoA).toBeNull();
  });
  it('mientras está conectado pide el reloj cada segundo', async () => {
    const t = await montar();
    await t.conectar();
    const antes = t.f.de('GetStreamStatus').length;
    t.f.respuestas.GetStreamStatus = { outputActive: true, outputTimecode: '00:42:16.000' };
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(t.f.de('GetStreamStatus')).toHaveLength(antes + 1);
    expect(t.v().control.transmision.tiempo).toBe('00:42:16');
  });
  it('si la carga falla, la intenta de nuevo', async () => {
    const t = await montar();
    t.f.fallan.add('GetSceneList');
    await t.conectar();
    expect(t.v().control.cargado).toBe(false);
    t.f.fallan.clear();
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(t.v().control.cargado).toBe(true);
  });
  it('al caerse no muestra datos viejos, deja de pedir el reloj y vuelve a pedir todo al reconectar', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.f.estado({ fase: 'sin_conexion', fallo: 'cortada', intento: 1 }));
    expect(t.v().cliente).toEqual({ fase: 'sin_conexion', fallo: 'cortada', intento: 1 });
    expect(t.v().control.cargado).toBe(false);
    expect(t.v().control.escenas).toEqual([]);
    const antes = t.f.pedidos.length;
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(t.f.pedidos).toHaveLength(antes);
    await t.conectar();
    expect(t.f.de('GetSceneList')).toHaveLength(2);
    expect(t.v().control.cargado).toBe(true);
  });
  it('elegirTransicion la manda, y al avisar OBS se vuelve a leer la elegida', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.v().elegirTransicion('Corte'));
    expect(t.f.de('SetCurrentSceneTransition')).toEqual([{ tipo: 'SetCurrentSceneTransition', datos: { transitionName: 'Corte' } }]);
    t.f.respuestas.GetCurrentSceneTransition = { transitionName: 'Corte', transitionFixed: true, transitionDuration: null };
    await act(async () => t.f.evento('CurrentSceneTransitionChanged', { transitionName: 'Corte' }));
    expect(t.f.de('GetCurrentSceneTransition')).toHaveLength(2);
    expect(t.v().control.transicion).toEqual({ nombre: 'Corte', fija: true, duracionMs: null });
  });
  it('cambiarDuracion manda el paso siguiente y se ve enseguida', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => {
      t.v().cambiarDuracion(1);
      t.v().cambiarDuracion(1);
    });
    expect(t.f.de('SetCurrentSceneTransitionDuration').map((p) => p.datos)).toEqual([{ transitionDuration: 800 }, { transitionDuration: 900 }]);
    expect(t.v().control.transicion?.duracionMs).toBe(900);
  });
  it('cambiarDuracion con una transición fija no manda nada', async () => {
    const t = await montar();
    t.f.respuestas.GetCurrentSceneTransition = { transitionName: 'Corte', transitionFixed: true, transitionDuration: null };
    await t.conectar();
    await act(async () => t.v().cambiarDuracion(1));
    expect(t.f.de('SetCurrentSceneTransitionDuration')).toEqual([]);
  });
  it('en segundo plano cierra; al volver conecta de nuevo', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => alAppState?.('background'));
    expect(t.f.cierres()).toBe(1);
    expect(t.v().control.cargado).toBe(false);
    expect(t.v().cliente).toEqual({ fase: 'conectando' });
    await act(async () => alAppState?.('active'));
    expect(t.f.conexiones).toHaveLength(2);
  });
  it('al desmontar cierra', async () => {
    const t = await montar();
    await act(async () => t.raiz.unmount());
    expect(t.f.cierres()).toBe(1);
  });
  it('al cambiar la conexión conecta con la nueva', async () => {
    const t = await montar();
    const otra: Conexion = { ip: '10.0.0.9', puerto: 4455, clave: null };
    await t.cambiar(otra);
    expect(t.f.conexiones).toEqual([CONEXION, otra]);
  });
});

const HOLA = { eventData: { pev: 1, parroquia: 'ciudad-arce', de: 'celular', tipo: 'hola' } };
const ESTADO = {
  pev: 1,
  parroquia: 'ciudad-arce',
  de: 'panel',
  tipo: 'estado',
  rotulos: [
    { id: 'lectura1', nombre: 'Primera lectura', texto: 'Isaías 40, 1-5', falta: false },
    { id: 'evangelio', nombre: 'Evangelio', texto: '', falta: true },
  ],
  alAire: 'lectura1',
  sigue: 'evangelio',
  salieron: ['lectura1'],
};

describe('usarControlObs: rótulos', () => {
  it('al conectar saluda al panel, y repite el saludo cada HOLA_MS', async () => {
    const t = await montar();
    expect(t.f.de('BroadcastCustomEvent')).toEqual([]);
    await t.conectar();
    expect(t.f.de('BroadcastCustomEvent')).toEqual([{ tipo: 'BroadcastCustomEvent', datos: HOLA }]);
    await act(async () => jest.advanceTimersByTime(HOLA_MS));
    expect(t.f.de('BroadcastCustomEvent')).toHaveLength(2);
  });
  it('sin estado del panel, el panel falta', async () => {
    const t = await montar();
    await t.conectar();
    expect(t.v().rotulos).toEqual(ROTULOS_INICIAL);
  });
  it('el estado del panel llega tal cual', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.f.evento('CustomEvent', ESTADO));
    expect(t.v().rotulos).toEqual({
      panel: 'conectado',
      rotulos: ESTADO.rotulos,
      alAire: 'lectura1',
      sigue: 'evangelio',
      salieron: ['lectura1'],
    });
  });
  it('el estado de otra parroquia o un mensaje roto no cambian nada', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.f.evento('CustomEvent', { ...ESTADO, parroquia: 'otra' }));
    await act(async () => t.f.evento('CustomEvent', { pev: 1, cualquier: 'cosa' }));
    await act(async () => t.f.evento('CustomEvent', HOLA.eventData));
    expect(t.v().rotulos).toEqual(ROTULOS_INICIAL);
  });
  it('sin estado durante PANEL_AUSENTE_MS, el panel vuelve a faltar', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.f.evento('CustomEvent', ESTADO));
    await act(async () => jest.advanceTimersByTime(PANEL_AUSENTE_MS - 1000));
    expect(t.v().rotulos.panel).toBe('conectado');
    await act(async () => t.f.evento('CustomEvent', ESTADO));
    await act(async () => jest.advanceTimersByTime(PANEL_AUSENTE_MS - 1000));
    expect(t.v().rotulos.panel).toBe('conectado');
    await act(async () => jest.advanceTimersByTime(1000));
    expect(t.v().rotulos).toEqual(ROTULOS_INICIAL);
  });
  it('al perder la conexión con OBS, los rótulos se vacían y deja de saludar', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.f.evento('CustomEvent', ESTADO));
    await act(async () => t.f.estado({ fase: 'sin_conexion', fallo: 'cortada', intento: 1 }));
    expect(t.v().rotulos).toEqual(ROTULOS_INICIAL);
    const antes = t.f.de('BroadcastCustomEvent').length;
    await act(async () => jest.advanceTimersByTime(HOLA_MS * 2));
    expect(t.f.de('BroadcastCustomEvent')).toHaveLength(antes);
  });
  it('mostrar, siguiente y ocultar mandan la orden y no cambian el estado por su cuenta', async () => {
    const t = await montar();
    await t.conectar();
    await act(async () => t.f.evento('CustomEvent', ESTADO));
    const antes = t.v().rotulos;
    await act(async () => {
      t.v().mostrarRotulo('evangelio');
      t.v().siguienteRotulo();
      t.v().ocultarRotulo();
    });
    const base = { pev: 1, parroquia: 'ciudad-arce', de: 'celular', tipo: 'orden' };
    expect(t.f.de('BroadcastCustomEvent').slice(1).map((p) => p.datos)).toEqual([
      { eventData: { ...base, orden: 'mostrar', id: 'evangelio' } },
      { eventData: { ...base, orden: 'siguiente' } },
      { eventData: { ...base, orden: 'ocultar' } },
    ]);
    expect(t.v().rotulos).toBe(antes);
  });
  it('una orden que OBS rechaza no revienta', async () => {
    const t = await montar();
    await t.conectar();
    t.f.fallan.add('BroadcastCustomEvent');
    await act(async () => t.v().siguienteRotulo());
    await act(async () => jest.advanceTimersByTime(HOLA_MS));
    expect(t.v().cliente).toEqual({ fase: 'conectado' });
  });
  it('sin conexión con OBS, una orden no manda nada', async () => {
    const t = await montar();
    await act(async () => t.v().mostrarRotulo('evangelio'));
    expect(t.f.de('BroadcastCustomEvent')).toEqual([]);
  });
});
