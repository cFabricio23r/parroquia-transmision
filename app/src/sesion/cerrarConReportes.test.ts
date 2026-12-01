import { cerrarConReportes } from './cerrarConReportes';

function armar(o: { cola: number[]; subir?: () => Promise<unknown>; igual?: boolean; enVivo?: boolean; cancelar?: boolean }) {
  const colas = [...o.cola];
  const ocultar = jest.fn();
  const d = {
    cola: jest.fn(async () => (colas.length > 1 ? (colas.shift() as number) : colas[0])),
    subir: jest.fn(o.subir ?? (async () => 'subido')),
    plazoMs: 10_000,
    ocultar,
    mostrar: jest.fn((cancelar: () => void) => {
      if (o.cancelar) cancelar();
      return ocultar;
    }),
    avisar: jest.fn(async () => o.igual ?? false),
    cerrar: jest.fn(async () => (o.enVivo ? { error: 'en-vivo' } : {})),
    enVivo: () => o.enVivo ?? false,
  };
  return d;
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('cerrar sesión con reportes', () => {
  it('sin cola cierra sin preguntar', async () => {
    const d = armar({ cola: [0] });
    await cerrarConReportes(d);
    expect(d.subir).not.toHaveBeenCalled();
    expect(d.avisar).not.toHaveBeenCalled();
    expect(d.cerrar).toHaveBeenCalledTimes(1);
  });

  it('con cola que se sube, cierra sin aviso', async () => {
    const d = armar({ cola: [2, 0] });
    await cerrarConReportes(d);
    expect(d.subir).toHaveBeenCalledTimes(1);
    expect(d.avisar).not.toHaveBeenCalled();
    expect(d.cerrar).toHaveBeenCalledTimes(1);
  });

  it('si no se sube en 10 s, avisa: «Volver» no cierra', async () => {
    const d = armar({ cola: [1], subir: () => new Promise(() => {}) });
    const p = cerrarConReportes(d);
    await jest.advanceTimersByTimeAsync(9_900);
    expect(d.avisar).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(200);
    await p;
    expect(d.avisar).toHaveBeenCalledTimes(1);
    expect(d.cerrar).not.toHaveBeenCalled();
  });

  it('«Cerrar sesión igual» cierra', async () => {
    const d = armar({ cola: [1], igual: true });
    await cerrarConReportes(d);
    expect(d.avisar).toHaveBeenCalledTimes(1);
    expect(d.cerrar).toHaveBeenCalledTimes(1);
  });

  it('en vivo no pregunta nada: cerrar lo rechaza como siempre', async () => {
    const d = armar({ cola: [1], enVivo: true });
    expect(await cerrarConReportes(d)).toEqual({ error: 'en-vivo' });
    expect(d.subir).not.toHaveBeenCalled();
    expect(d.avisar).not.toHaveBeenCalled();
  });

  it('si empezó a transmitir mientras subía, no avisa nada: cerrar lo rechaza', async () => {
    const d = armar({ cola: [1], subir: () => new Promise(() => {}), igual: true });
    let enVivo = false;
    const p = cerrarConReportes({ ...d, enVivo: () => enVivo });
    enVivo = true;
    await jest.advanceTimersByTimeAsync(10_100);
    await p;
    expect(d.avisar).not.toHaveBeenCalled();
    expect(d.cerrar).toHaveBeenCalledTimes(1);
  });

  it('muestra que está subiendo hasta terminar', async () => {
    const d = armar({ cola: [1, 0] });
    await cerrarConReportes(d);
    expect(d.mostrar).toHaveBeenCalledTimes(1);
    expect(d.ocultar).toHaveBeenCalledTimes(1);
  });

  it('«Cancelar» mientras sube: no avisa ni cierra', async () => {
    const d = armar({ cola: [1, 0], subir: () => new Promise(() => {}), cancelar: true });
    expect(await cerrarConReportes(d)).toEqual({});
    expect(d.ocultar).toHaveBeenCalledTimes(1);
    expect(d.avisar).not.toHaveBeenCalled();
    expect(d.cerrar).not.toHaveBeenCalled();
  });

  it('si la cola no se puede leer, puede haber reportes: avisa', async () => {
    const d = armar({ cola: [0], igual: true });
    d.cola.mockRejectedValue(new Error('x'));
    await cerrarConReportes(d);
    expect(d.avisar).toHaveBeenCalledTimes(1);
    expect(d.cerrar).toHaveBeenCalledTimes(1);
  });

  it('un error al subir no traba el cierre', async () => {
    const e = armar({ cola: [1], subir: () => Promise.reject(new Error('x')), igual: true });
    await cerrarConReportes(e);
    expect(e.avisar).toHaveBeenCalledTimes(1);
  });

  it('dos toques seguidos son un solo cierre', async () => {
    const d = armar({ cola: [1], subir: () => new Promise(() => {}), igual: true });
    const p = cerrarConReportes(d);
    const q = cerrarConReportes(d);
    await jest.advanceTimersByTimeAsync(10_100);
    await Promise.all([p, q]);
    expect(d.avisar).toHaveBeenCalledTimes(1);
    expect(d.cerrar).toHaveBeenCalledTimes(1);
  });
});
