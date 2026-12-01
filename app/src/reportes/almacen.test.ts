import type { NativoDatos } from '../semana/almacen';
import { crearAlmacenReportes } from './almacen';
import { cerrar, empezar } from './anotador';
import type { EnCurso, Reporte } from './tipos';

const H0 = Date.parse('2026-11-29T10:00:00Z');

function curso(id: string, extra: Partial<EnCurso> = {}): EnCurso {
  return {
    ...empezar({ id, parroquiaId: 'p1', usuarioId: 'u1', transmitio: 'Ana', panel: null, respaldo: false, ahora: new Date(H0) }),
    ...extra,
  };
}
const reporte = (id: string, extra: Partial<EnCurso> = {}): Reporte => cerrar(curso(id, extra), 'despedida', new Date(H0 + 60_000));

function enMemoria() {
  const archivos = new Map<string, string>();
  const espera: { actual: Promise<void> } = { actual: Promise.resolve() };
  const fallar = { leer: false, guardar: false, borrar: false };
  let guardados = 0;
  const nativo: NativoDatos = {
    async leerDatosApp(n) {
      if (fallar.leer) throw new Error('x');
      return archivos.get(n) ?? null;
    },
    async guardarDatosApp(n, t) {
      await espera.actual;
      if (fallar.guardar) throw new Error('x');
      guardados++;
      archivos.set(n, t);
    },
    async borrarDatosApp(n) {
      if (fallar.borrar) throw new Error('x');
      archivos.delete(n);
    },
  };
  return { archivos, nativo, fallar, espera, guardados: () => guardados };
}

let aviso: jest.SpyInstance;
beforeEach(() => {
  aviso = jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => aviso.mockRestore());

describe('almacén de reportes', () => {
  it('curso → terminar → cola, y el curso se borra', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    await a.guardarCurso(curso('r1'));
    expect([...m.archivos.keys()]).toEqual(['reporte-curso']);
    await a.terminar(reporte('r1'));
    expect([...m.archivos.keys()]).toEqual(['reportes-cola']);
    expect(await a.leerCola()).toEqual([reporte('r1')]);
  });

  it('dos seguidos quedan los dos; uno repetido no se duplica', async () => {
    const a = crearAlmacenReportes(enMemoria().nativo);
    void a.terminar(reporte('r1'));
    void a.terminar(reporte('r2'));
    await a.terminar(reporte('r2'));
    expect((await a.leerCola()).map((r) => r.id)).toEqual(['r1', 'r2']);
  });

  it('quedan los 20 últimos', async () => {
    const a = crearAlmacenReportes(enMemoria().nativo);
    for (let i = 1; i <= 21; i++) await a.terminar(reporte('r' + i));
    const ids = (await a.leerCola()).map((r) => r.id);
    expect(ids).toHaveLength(20);
    expect(ids[0]).toBe('r2');
  });

  it('terminar uno no borra el curso de otro que ya empezó', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    await a.guardarCurso(curso('r2'));
    await a.terminar(reporte('r1'));
    expect(m.archivos.has('reporte-curso')).toBe(true);
  });

  it('recuperar: el que quedó en curso pasa a la cola como cerrada, a su última hora', async () => {
    const m = enMemoria();
    await crearAlmacenReportes(m.nativo).guardarCurso(curso('r1', { ultimaHora: new Date(H0 + 90_000).toISOString() }));
    const a = crearAlmacenReportes(m.nativo);
    await a.recuperar();
    const [r] = await a.leerCola();
    expect(r).toMatchObject({ id: 'r1', completo: false, termino: new Date(H0 + 90_000).toISOString(), resumen: { motivo: 'cerrada', duracionSeg: 90 } });
    expect(m.archivos.has('reporte-curso')).toBe(false);
  });

  it('si falló borrar el curso, recuperar no duplica ni pisa el bueno', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    await a.guardarCurso(curso('r1'));
    m.fallar.borrar = true;
    await a.terminar(reporte('r1'));
    m.fallar.borrar = false;
    const b = crearAlmacenReportes(m.nativo);
    await b.recuperar();
    expect(await b.leerCola()).toEqual([reporte('r1')]);
  });

  it('si no se pudo guardar la cola, el curso queda para recuperarlo', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    await a.guardarCurso(curso('r1'));
    m.fallar.guardar = true;
    await a.terminar(reporte('r1'));
    m.fallar.guardar = false;
    expect(m.archivos.has('reporte-curso')).toBe(true);
  });

  it('un archivo roto es «nada»', async () => {
    const m = enMemoria();
    m.archivos.set('reporte-curso', '{');
    m.archivos.set('reportes-cola', '[{"id":3},null,"x"]');
    const a = crearAlmacenReportes(m.nativo);
    await a.recuperar();
    expect(await a.leerCola()).toEqual([]);
    m.archivos.set('reporte-curso', JSON.stringify({ id: 'r1', sucesos: 'no' }));
    await a.recuperar();
    expect(await a.leerCola()).toEqual([]);
  });

  it('mientras uno espera, el guardado nuevo lo reemplaza', async () => {
    const m = enMemoria();
    let soltar!: () => void;
    m.espera.actual = new Promise((r) => (soltar = r));
    const a = crearAlmacenReportes(m.nativo);
    void a.guardarCurso(curso('r1', { calor: 1 }));
    await Promise.resolve();
    for (let i = 2; i <= 9; i++) void a.guardarCurso(curso('r1', { calor: i }));
    soltar();
    await a.esperar();
    expect(m.guardados()).toBeLessThanOrEqual(2);
    expect(JSON.parse(m.archivos.get('reporte-curso')!).calor).toBe(9);
  });

  it('borrarTodo con un guardado en fila no deja nada, y ese curso no revive', async () => {
    const m = enMemoria();
    let soltar!: () => void;
    m.espera.actual = new Promise((r) => (soltar = r));
    const a = crearAlmacenReportes(m.nativo);
    await Promise.resolve();
    void a.guardarCurso(curso('r1'));
    void a.terminar(reporte('r0'));
    const listo = a.borrarTodo();
    void a.guardarCurso(curso('r1'));
    void a.terminar(reporte('r1'));
    soltar();
    await listo;
    await a.esperar();
    expect([...m.archivos.keys()]).toEqual([]);
    await a.guardarCurso(curso('r2'));
    expect(m.archivos.has('reporte-curso')).toBe(true);
  });

  it('borrarParroquia deja los de otra', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    await a.terminar(reporte('r1'));
    await a.terminar(reporte('r2', { parroquiaId: 'p2' }));
    await a.guardarCurso(curso('r3', { parroquiaId: 'p2' }));
    await a.borrarParroquia('p1');
    expect((await a.leerCola()).map((r) => r.id)).toEqual(['r2']);
    expect(m.archivos.has('reporte-curso')).toBe(true);
    await a.borrarParroquia('p2');
    expect(m.archivos.has('reporte-curso')).toBe(false);
    await a.guardarCurso(curso('r3', { parroquiaId: 'p2' }));
    expect(m.archivos.has('reporte-curso')).toBe(false);
  });

  it('quitar y avisar a quien escucha', async () => {
    const a = crearAlmacenReportes(enMemoria().nativo);
    const cb = jest.fn();
    const dejar = a.suscribir(cb);
    await a.terminar(reporte('r1'));
    await a.quitar('r1');
    expect(await a.leerCola()).toEqual([]);
    expect(cb).toHaveBeenCalledTimes(2);
    dejar();
    await a.terminar(reporte('r2'));
    expect(cb).toHaveBeenCalledTimes(2);
  });

  it('si el nativo falla, nadie se entera: sin datos en la consola', async () => {
    const m = enMemoria();
    m.fallar.leer = m.fallar.guardar = m.fallar.borrar = true;
    const a = crearAlmacenReportes(m.nativo);
    await a.guardarCurso(curso('r1'));
    await a.terminar(reporte('r1'));
    await a.recuperar();
    await a.quitar('r1');
    await a.borrarParroquia('p1');
    await a.borrarTodo();
    expect(await a.leerCola()).toEqual([]);
    for (const [x] of aviso.mock.calls) expect(x).toMatch(/^reportes: /);
  });

  it('si no se puede leer la cola, no se pisa lo que había', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    await a.terminar(reporte('r1'));
    m.fallar.leer = true;
    await a.terminar(reporte('r2'));
    m.fallar.leer = false;
    expect((await a.leerCola()).map((r) => r.id)).toEqual(['r1', 'r2']);
  });

  it('si la cola no se pudo guardar, el reporte sigue a la vista y no lo pisa el siguiente en curso', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    await a.guardarCurso(curso('r1'));
    m.fallar.guardar = true;
    await a.terminar(reporte('r1'));
    expect((await a.leerCola()).map((r) => r.id)).toEqual(['r1']);
    await a.guardarCurso(curso('r2'));
    m.fallar.guardar = false;
    expect(JSON.parse(m.archivos.get('reporte-curso')!).id).toBe('r1');
    await a.guardarCurso(curso('r2'));
    expect(JSON.parse(m.archivos.get('reporte-curso')!).id).toBe('r2');
    expect(JSON.parse(m.archivos.get('reportes-cola')!).map((r: Reporte) => r.id)).toEqual(['r1']);
    expect((await a.leerCola()).map((r) => r.id)).toEqual(['r1']);
  });

  it('el que no se pudo guardar se quita al subirlo y lo borra una limpieza', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    m.fallar.guardar = true;
    await a.terminar(reporte('r1'));
    await a.terminar(reporte('r2', { parroquiaId: 'p2' }));
    await a.terminar(reporte('r3'));
    await a.quitar('r1', 'subido');
    expect((await a.leerCola()).map((r) => r.id)).toEqual(['r2', 'r3']);
    await a.borrarParroquia('p2');
    expect((await a.leerCola()).map((r) => r.id)).toEqual(['r3']);
    await a.borrarTodo();
    expect(await a.leerCola()).toEqual([]);
  });

  it('dice cómo terminó cada uno, aunque no se haya podido quitar del archivo', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    await a.terminar(reporte('r1'));
    expect(a.final('r1')).toBeNull();
    m.fallar.leer = true;
    await a.quitar('r1', 'subido');
    expect(a.final('r1')).toBe('subido');
  });

  it('contar espera lo que está en fila y falla si no se puede leer', async () => {
    const m = enMemoria();
    const a = crearAlmacenReportes(m.nativo);
    void a.terminar(reporte('r1'));
    expect(await a.contar()).toBe(1);
    m.fallar.leer = true;
    await expect(a.contar()).rejects.toThrow();
  });
});
