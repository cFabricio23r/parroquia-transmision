// Pruebas del reductor del control de OBS. Los nombres de escenas son de ejemplo: la app no asume ninguno.
import { Accion, cambiarDuracion, enPausa, EstadoControl, INICIAL, reducir, textoDuracion } from './estadoControl';

// GetSceneList las da de abajo hacia arriba (supuesto del plan): en OBS se ven Altar, Ambón, Coro.
const LISTA = {
  currentProgramSceneName: 'Altar',
  scenes: [
    { sceneIndex: 0, sceneName: 'Coro' },
    { sceneIndex: 1, sceneName: 'Ambón' },
    { sceneIndex: 2, sceneName: 'Altar' },
  ],
};
const TRANSICIONES = {
  currentSceneTransitionName: 'Fundido',
  transitions: [
    { transitionName: 'Corte', transitionKind: 'cut_transition', transitionFixed: true, transitionConfigurable: false },
    { transitionName: 'Fundido', transitionKind: 'fade_transition', transitionFixed: false, transitionConfigurable: false },
  ],
};
const ACTUAL = { transitionName: 'Fundido', transitionKind: 'fade_transition', transitionFixed: false, transitionDuration: 700, transitionConfigurable: false };
const VIVO = { outputActive: true, outputReconnecting: false, outputTimecode: '00:42:15.123', outputDuration: 2535123 };

const cargar = (cambios: Partial<Extract<Accion, { tipo: 'cargado' }>> = {}): EstadoControl =>
  reducir(INICIAL, { tipo: 'cargado', escenas: LISTA, transiciones: TRANSICIONES, transicion: ACTUAL, transmision: VIVO, ...cambios });
const evento = (e: EstadoControl, nombre: string, datos: Record<string, unknown> = {}) => reducir(e, { tipo: 'evento', nombre, datos });

describe('cargado', () => {
  it('muestra las escenas en el orden de OBS, numeradas desde 1', () => {
    expect(cargar().escenas).toEqual([
      { nombre: 'Altar', numero: 1 },
      { nombre: 'Ambón', numero: 2 },
      { nombre: 'Coro', numero: 3 },
    ]);
  });
  it('toma la escena al aire, las transiciones, la elegida y la transmisión', () => {
    const e = cargar();
    expect(e.cargado).toBe(true);
    expect(e.alAire).toBe('Altar');
    expect(e.pasandoA).toBeNull();
    expect(e.transiciones).toEqual([
      { nombre: 'Corte', fija: true },
      { nombre: 'Fundido', fija: false },
    ]);
    expect(e.transicion).toEqual({ nombre: 'Fundido', fija: false, duracionMs: 700 });
    expect(e.transmision).toEqual({ activa: true, tiempo: '00:42:15' });
  });
  it('sin transmitir no hay tiempo', () => {
    expect(cargar({ transmision: { outputActive: false, outputTimecode: '00:00:00.000' } }).transmision).toEqual({ activa: false, tiempo: null });
  });
  it('lista vacía', () => {
    const e = cargar({ escenas: { currentProgramSceneName: null, scenes: [] } });
    expect(e.cargado).toBe(true);
    expect(e.escenas).toEqual([]);
    expect(e.alAire).toBeNull();
  });
  it('datos con forma inesperada se ignoran sin lanzar', () => {
    const e = cargar({ escenas: 'x', transiciones: null, transicion: 7, transmision: undefined });
    expect(e).toEqual({ ...INICIAL, cargado: true });
    const f = cargar({ escenas: { currentProgramSceneName: 9, scenes: [{ sceneName: 3 }, null, { sceneName: 'Altar' }] }, transiciones: { transitions: [{ transitionName: 'Corte' }, 4] } });
    expect(f.escenas).toEqual([{ nombre: 'Altar', numero: 1 }]);
    expect(f.alAire).toBeNull();
    expect(f.transiciones).toEqual([{ nombre: 'Corte', fija: false }]);
  });
  it('una transición fija llega sin duración', () => {
    expect(cargar({ transicion: { transitionName: 'Corte', transitionFixed: true, transitionDuration: null } }).transicion).toEqual({ nombre: 'Corte', fija: true, duracionMs: null });
  });
});

describe('pedir_escena', () => {
  it('deja la pausa con la escena pedida y no toca la que está al aire', () => {
    const e = reducir(cargar(), { tipo: 'pedir_escena', nombre: 'Coro' });
    expect(e.pasandoA).toBe('Coro');
    expect(e.alAire).toBe('Altar');
    expect(enPausa(e)).toBe(true);
  });
  it('la que ya está al aire no cambia nada', () => {
    const e = cargar();
    expect(reducir(e, { tipo: 'pedir_escena', nombre: 'Altar' })).toBe(e);
  });
  it('foco 1: dos toques seguidos, vale el primero', () => {
    const a = reducir(cargar(), { tipo: 'pedir_escena', nombre: 'Ambón' });
    const b = reducir(a, { tipo: 'pedir_escena', nombre: 'Coro' });
    expect(b.pasandoA).toBe('Ambón');
    expect(b).toBe(a);
  });
  it('una escena que no está en la lista no cambia nada', () => {
    const e = cargar();
    expect(reducir(e, { tipo: 'pedir_escena', nombre: 'Inventada' })).toBe(e);
  });
  it('sin cargar no cambia nada', () => {
    expect(reducir(INICIAL, { tipo: 'pedir_escena', nombre: 'Altar' })).toBe(INICIAL);
  });
});

describe('pausa', () => {
  it('foco 2: si el aviso no llega, la pausa vence sola y lo que está al aire no cambia', () => {
    const e = reducir(reducir(cargar(), { tipo: 'pedir_escena', nombre: 'Coro' }), { tipo: 'pausa_vencida' });
    expect(e.pasandoA).toBeNull();
    expect(e.alAire).toBe('Altar');
    expect(enPausa(e)).toBe(false);
  });
  it('CurrentProgramSceneChanged fija la escena al aire y levanta la pausa', () => {
    const e = evento(reducir(cargar(), { tipo: 'pedir_escena', nombre: 'Coro' }), 'CurrentProgramSceneChanged', { sceneName: 'Coro' });
    expect(e.alAire).toBe('Coro');
    expect(e.pasandoA).toBeNull();
  });
  it('SceneTransitionStarted no cambia la escena pedida', () => {
    const a = reducir(cargar(), { tipo: 'pedir_escena', nombre: 'Coro' });
    expect(evento(a, 'SceneTransitionStarted', { transitionName: 'Fundido' }).pasandoA).toBe('Coro');
    expect(evento(cargar(), 'SceneTransitionStarted', { transitionName: 'Fundido' }).pasandoA).toBeNull();
  });
  it('SceneTransitionEnded levanta la pausa', () => {
    const a = reducir(cargar(), { tipo: 'pedir_escena', nombre: 'Coro' });
    expect(evento(a, 'SceneTransitionEnded', { transitionName: 'Fundido' }).pasandoA).toBeNull();
  });
});

describe('avisos de OBS', () => {
  it('foco 3: alguien cambia la escena en la PC', () => {
    expect(evento(cargar(), 'CurrentProgramSceneChanged', { sceneName: 'Ambón' }).alAire).toBe('Ambón');
  });
  it('CurrentProgramSceneChanged sin nombre se ignora', () => {
    const e = cargar();
    expect(evento(e, 'CurrentProgramSceneChanged', { sceneName: 4 })).toBe(e);
  });
  it('SceneListChanged cambia la lista', () => {
    const e = evento(cargar(), 'SceneListChanged', { scenes: [{ sceneName: 'Nueva' }, { sceneName: 'Altar' }] });
    expect(e.escenas).toEqual([
      { nombre: 'Altar', numero: 1 },
      { nombre: 'Nueva', numero: 2 },
    ]);
    expect(e.alAire).toBe('Altar');
  });
  it('si la escena al aire desaparece de la lista, queda sin escena al aire', () => {
    const e = evento(cargar(), 'SceneListChanged', { scenes: [{ sceneName: 'Coro' }] });
    expect(e.alAire).toBeNull();
  });
  it('si la escena pedida desaparece de la lista, se levanta la pausa', () => {
    const a = reducir(cargar(), { tipo: 'pedir_escena', nombre: 'Coro' });
    expect(evento(a, 'SceneListChanged', { scenes: [{ sceneName: 'Altar' }] }).pasandoA).toBeNull();
  });
  it('SceneListChanged con forma rara se ignora', () => {
    const e = cargar();
    expect(evento(e, 'SceneListChanged', { scenes: 'x' })).toBe(e);
  });
  it('CurrentSceneTransitionChanged elige otra, con lo que se sabe de la lista', () => {
    expect(evento(cargar(), 'CurrentSceneTransitionChanged', { transitionName: 'Corte' }).transicion).toEqual({ nombre: 'Corte', fija: true, duracionMs: null });
  });
  it('CurrentSceneTransitionChanged a una no fija conserva la duración conocida', () => {
    const a = evento(cargar(), 'CurrentSceneTransitionChanged', { transitionName: 'Corte' });
    expect(evento(cargar(), 'CurrentSceneTransitionChanged', { transitionName: 'Fundido' }).transicion).toEqual({ nombre: 'Fundido', fija: false, duracionMs: 700 });
    expect(evento(a, 'CurrentSceneTransitionChanged', { transitionName: 'Fundido' }).transicion).toEqual({ nombre: 'Fundido', fija: false, duracionMs: null });
  });
  it('CurrentSceneTransitionDurationChanged cambia la duración', () => {
    expect(evento(cargar(), 'CurrentSceneTransitionDurationChanged', { transitionDuration: 1200 }).transicion?.duracionMs).toBe(1200);
  });
  it('StreamStateChanged: se corta y vuelve', () => {
    const cortada = evento(cargar(), 'StreamStateChanged', { outputActive: false, outputState: 'OBS_WEBSOCKET_OUTPUT_STOPPED' });
    expect(cortada.transmision).toEqual({ activa: false, tiempo: null });
    expect(evento(cortada, 'StreamStateChanged', { outputActive: true, outputState: 'OBS_WEBSOCKET_OUTPUT_STARTED' }).transmision).toEqual({ activa: true, tiempo: null });
  });
  it('un aviso que no se atiende no cambia nada', () => {
    const e = cargar();
    expect(evento(e, 'InputMuteStateChanged', { inputName: 'Mic', inputMuted: true })).toBe(e);
  });
  it('un aviso antes de cargar no cambia nada', () => {
    expect(evento(INICIAL, 'CurrentProgramSceneChanged', { sceneName: 'Altar' })).toBe(INICIAL);
  });
});

describe('respuestas sueltas', () => {
  it('transmision: el reloj avanza', () => {
    const e = reducir(cargar(), { tipo: 'transmision', transmision: { outputActive: true, outputTimecode: '00:42:16.001' } });
    expect(e.transmision).toEqual({ activa: true, tiempo: '00:42:16' });
  });
  it('transmision con forma rara se ignora', () => {
    const e = cargar();
    expect(reducir(e, { tipo: 'transmision', transmision: null })).toBe(e);
  });
  it('transicion_actual: lo que respondió OBS', () => {
    const e = reducir(cargar(), { tipo: 'transicion_actual', transicion: { transitionName: 'Corte', transitionFixed: true, transitionDuration: null } });
    expect(e.transicion).toEqual({ nombre: 'Corte', fija: true, duracionMs: null });
  });
});

describe('desconectado', () => {
  it('vuelve al inicio: no se muestran datos viejos como actuales', () => {
    expect(reducir(reducir(cargar(), { tipo: 'pedir_escena', nombre: 'Coro' }), { tipo: 'desconectado' })).toEqual(INICIAL);
  });
});

describe('duración', () => {
  it.each([
    [700, 1, 800],
    [100, -1, 100],
    [5000, 1, 5000],
    [750, 1, 800],
    [750, -1, 700],
    [700, -1, 600],
    [20000, -1, 5000],
    [50, 1, 100],
  ] as const)('cambiarDuracion(%p, %p) → %p', (a, s, r) => {
    expect(cambiarDuracion(a, s)).toBe(r);
  });
  it('textoDuracion', () => {
    expect(textoDuracion(700)).toBe('0.7 s');
    expect(textoDuracion(2000)).toBe('2.0 s');
  });
});
