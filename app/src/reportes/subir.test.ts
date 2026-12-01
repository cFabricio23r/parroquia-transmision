import { crearLimpiezas, crearSincronizador } from '../sincronizar/sincronizar';
import type { SesionApp } from '../sesion/sesion';
import type { ClienteSupabase, ErrorSupabase, Resultado, SesionSupabase } from '../supabase/cliente';
import { crearAlmacenReportes, type AlmacenReportes } from './almacen';
import { cerrar, empezar } from './anotador';
import { crearSubida, filaDe, registrarReportes } from './subir';
import type { Reporte } from './tipos';

const SESION: SesionSupabase = { accessToken: 'a', refreshToken: 'r', expiraEn: 9e9, usuarioId: 'u1', correo: 'x@y.z' };
const H0 = new Date('2026-11-29T10:00:00Z');

function reporte(id: string, usuarioId = 'u1', parroquiaId = 'p1'): Reporte {
  const c = empezar({ id, parroquiaId, usuarioId, transmitio: 'Ana', panel: null, respaldo: false, ahora: H0 });
  return cerrar(c, 'despedida', new Date(H0.getTime() + 60_000));
}

function almacen(): AlmacenReportes {
  const archivos = new Map<string, string>();
  return crearAlmacenReportes({
    leerDatosApp: async (n) => archivos.get(n) ?? null,
    guardarDatosApp: async (n, t) => void archivos.set(n, t),
    borrarDatosApp: async (n) => void archivos.delete(n),
  });
}

async function armar(respuestas: Array<Resultado<unknown[]> | 'auth'>, ids = ['r1']) {
  const a = almacen();
  for (const id of ids) await a.terminar(reporte(id));
  const insertar = jest.fn(async (..._a: unknown[]) => respuestas.shift() as Resultado<unknown[]>);
  const sesion = {
    conSesion: jest.fn(async (fn: (s: SesionSupabase) => Promise<Resultado<unknown>>) => {
      if (respuestas[0] === 'auth') {
        respuestas.shift();
        return { ok: false, error: { tipo: 'sesion-invalida' } };
      }
      return fn(SESION);
    }),
  } as unknown as SesionApp;
  const estado = { enVivo: false, cuenta: 'u1' as string | null };
  const s = crearSubida({
    almacen: a, cuentaId: () => estado.cuenta, enVivo: () => estado.enVivo, sesion,
    cliente: { insertarSiFalta: insertar } as unknown as ClienteSupabase,
  });
  return { a, s, insertar, estado, cola: async () => (await a.leerCola()).map((r) => r.id) };
}

const bien: Resultado<unknown[]> = { ok: true, valor: [{}] };
const mal = (error: ErrorSupabase): Resultado<unknown[]> => ({ ok: false, error });

let aviso: jest.SpyInstance;
beforeEach(() => {
  aviso = jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => aviso.mockRestore());

describe('subir', () => {
  it('inserta la fila y la quita', async () => {
    const x = await armar([bien]);
    expect(await x.s.subir()).toBe('subido');
    expect(x.insertar).toHaveBeenCalledWith(SESION, 'reportes', [filaDe(reporte('r1'))], 'id');
    expect(await x.cola()).toEqual([]);
  });

  it('la fila lleva las columnas de la base y nada más', () => {
    const r = reporte('r1');
    expect(filaDe(r)).toEqual({
      id: 'r1', parroquia_id: 'p1', transmitio: 'Ana', tipo: 'otra', tipo_nombre: 'Transmisión',
      empezo: r.empezo, termino: r.termino, completo: true, resumen: r.resumen, sucesos: r.sucesos,
    });
  });

  it('si ya estaba (respuesta perdida), también la quita', async () => {
    const x = await armar([{ ok: true, valor: [] }]);
    expect(await x.s.subir()).toBe('subido');
    expect(await x.cola()).toEqual([]);
  });

  it('sin nada, no hace nada', async () => {
    const x = await armar([], []);
    expect(await x.s.subir()).toBe('nada');
    expect(x.insertar).not.toHaveBeenCalled();
  });

  it.each<[string, Resultado<unknown[]> | 'auth']>([
    ['sin red o 5xx', mal({ tipo: 'sin-conexion' })],
    ['408', mal({ tipo: 'servidor', estado: 408 })],
    ['425', mal({ tipo: 'servidor', estado: 425 })],
    ['429', mal({ tipo: 'servidor', estado: 429 })],
    ['401', mal({ tipo: 'sesion-invalida' })],
    ['403', mal({ tipo: 'permiso' })],
    ['404', mal({ tipo: 'servidor', estado: 404, codigo: 'PGRST205' })],
    ['409', mal({ tipo: 'servidor', estado: 409, codigo: '23503' })],
    ['la sesión', 'auth'],
  ])('queda si falla: %s', async (_n, r) => {
    const x = await armar([r, bien], ['r1']);
    expect(await x.s.subir()).toBe('queda');
    expect(await x.cola()).toEqual(['r1']);
  });

  it.each<ErrorSupabase>([
    { tipo: 'servidor', estado: 400, codigo: '23514' },
    { tipo: 'servidor', estado: 422, codigo: '22P02' },
    { tipo: 'servidor', estado: 422, codigo: '22023' },
  ])('la base dice que el contenido es inválido (%j): se descarta con aviso y sigue', async (e) => {
    const x = await armar([mal(e), bien], ['r1', 'r2']);
    expect(await x.s.subir()).toBe('subido');
    expect(await x.cola()).toEqual([]);
    expect(aviso.mock.calls).toEqual([['reportes: uno no sirve y se descartó']]);
  });

  it('un 400 sin código (un filtro de la red, por ejemplo) no descarta nada', async () => {
    const x = await armar([mal({ tipo: 'servidor', estado: 400 })]);
    expect(await x.s.subir()).toBe('queda');
    expect(await x.cola()).toEqual(['r1']);
  });

  it('queda dicho cuál se subió y cuál se rechazó', async () => {
    const x = await armar([bien, mal({ tipo: 'servidor', estado: 400, codigo: '23514' })], ['r1', 'r2']);
    await x.s.subir();
    expect([x.a.final('r1'), x.a.final('r2')]).toEqual(['subido', 'rechazado']);
  });

  it('un 400 de la sesión vencida no descarta nada', async () => {
    const x = await armar([mal({ tipo: 'servidor', estado: 400, codigo: 'PGRST301' })]);
    expect(await x.s.subir()).toBe('queda');
    expect(await x.cola()).toEqual(['r1']);
  });

  it('un 403 de una parroquia no frena a las demás; sin red, sí', async () => {
    const x = await armar([mal({ tipo: 'permiso' }), bien], ['r1', 'r2']);
    expect(await x.s.subir()).toBe('queda');
    expect(await x.cola()).toEqual(['r1']);
    const y = await armar([mal({ tipo: 'sin-conexion' })], ['r1', 'r2']);
    expect(await y.s.subir()).toBe('queda');
    expect(y.insertar).toHaveBeenCalledTimes(1);
  });

  it('en vivo no sube, y entre uno y otro se vuelve a mirar', async () => {
    const x = await armar([bien, bien], ['r1', 'r2']);
    x.estado.enVivo = true;
    expect(await x.s.subir()).toBe('saltada');
    expect(x.insertar).not.toHaveBeenCalled();
    x.estado.enVivo = false;
    x.insertar.mockImplementationOnce(async () => {
      x.estado.enVivo = true;
      return bien;
    });
    expect(await x.s.subir()).toBe('saltada');
    expect(await x.cola()).toEqual(['r2']);
  });

  it('los de otra cuenta no se tocan; sin cuenta, nada', async () => {
    const x = await armar([bien]);
    x.estado.cuenta = 'u2';
    expect(await x.s.subir()).toBe('nada');
    x.estado.cuenta = null;
    expect(await x.s.subir()).toBe('nada');
    expect(x.insertar).not.toHaveBeenCalled();
    expect(await x.cola()).toEqual(['r1']);
  });

  it('si la cuenta cambia a mitad, los que siguen no se suben con la otra', async () => {
    const x = await armar([bien, bien], ['r1', 'r2']);
    x.insertar.mockImplementationOnce(async () => {
      x.estado.cuenta = 'u2';
      return bien;
    });
    await x.s.subir();
    expect(x.insertar).toHaveBeenCalledTimes(1);
    expect(await x.cola()).toEqual(['r2']);
  });

  it('dos a la vez hacen una sola corrida', async () => {
    const x = await armar([bien]);
    const [p, q] = [x.s.subir(), x.s.subir()];
    expect(x.s.enCurso()).toBe(true);
    expect(await p).toBe('subido');
    expect(await q).toBe('subido');
    expect(x.insertar).toHaveBeenCalledTimes(1);
    expect(x.s.enCurso()).toBe(false);
  });

  it('el que termina mientras otra corrida va en camino también sale', async () => {
    const x = await armar([bien, bien], ['r1']);
    x.insertar.mockImplementationOnce(async () => {
      await x.a.terminar(reporte('r2'));
      return bien;
    });
    expect(await x.s.subir()).toBe('subido');
    expect(await x.cola()).toEqual([]);
  });

  it('espera a lo que se está guardando', async () => {
    const x = await armar([bien], []);
    void x.a.terminar(reporte('r9'));
    expect(await x.s.subir()).toBe('subido');
  });

  it('si algo lanza, no sale', async () => {
    const x = await armar([]);
    x.insertar.mockImplementation(async () => {
      throw new Error('secreto');
    });
    expect(await x.s.subir()).toBe('queda');
    expect(JSON.stringify(aviso.mock.calls)).not.toContain('secreto');
  });
});

describe('registrarReportes', () => {
  it('corre en los tres momentos y sus limpiezas borran', async () => {
    const x = await armar([bien], ['r1']);
    const s = crearSincronizador();
    const l = crearLimpiezas();
    const subida = { subir: jest.fn(async () => 'nada' as const), enCurso: () => false };
    const recuperar = jest.spyOn(x.a, 'recuperar');
    const { ya } = registrarReportes(s, l, subida, x.a);
    expect(recuperar).toHaveBeenCalledTimes(1);
    const base = { parroquia: { id: 'p1', slug: 's', nombre: 'n' }, sesion: {} as SesionApp, cliente: {} as ClienteSupabase, enVivo: () => false, sigueElegida: () => true };
    for (const m of ['abrir', 'antes-de-iniciar', 'al-terminar'] as const) await s.sincronizar(m, base);
    expect(subida.subir).toHaveBeenCalledTimes(3);
    ya();
    expect(subida.subir).toHaveBeenCalledTimes(4);
    await x.a.terminar(reporte('r2', 'u1', 'p2'));
    await l.limpiar({ tipo: 'parroquia', parroquia: { id: 'p1', slug: 's', nombre: 'n' } });
    expect(await x.cola()).toEqual(['r2']);
    await l.limpiar({ tipo: 'todo' });
    expect(await x.cola()).toEqual([]);
  });
});
