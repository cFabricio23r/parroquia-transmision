// Pruebas del guardado de la conexión con OBS por parroquia. Las contraseñas son falsas.
import { crearAlmacenObs, llaveObs, registrarControlObs } from './almacenObs';
import { Conexion } from './protocolo';
import { crearLimpiezas } from '../sincronizar/sincronizar';

function storeFalso() {
  const mapa: Record<string, string> = {};
  return {
    mapa,
    getItemAsync: async (k: string) => (k in mapa ? mapa[k] : null),
    setItemAsync: async (k: string, v: string) => {
      mapa[k] = v;
    },
    deleteItemAsync: async (k: string) => {
      delete mapa[k];
    },
  };
}
const A: Conexion = { ip: '192.168.1.20', puerto: 4455, clave: 'CLAVE-FALSA-1' };
const B: Conexion = { ip: '10.0.0.7', puerto: 4460, clave: null };
const PARROQUIA = { id: 'p-1', slug: 'ciudad-arce', nombre: 'Ciudad Arce' };

describe('almacenObs', () => {
  it('la llave lleva el slug', () => {
    expect(llaveObs('ciudad-arce')).toBe('pev_app_obs_ciudad-arce_v1');
    expect(() => llaveObs('../x')).toThrow();
  });
  it('guarda y lee', async () => {
    const a = crearAlmacenObs(storeFalso());
    await expect(a.leer('ciudad-arce')).resolves.toBeNull();
    await a.guardar('ciudad-arce', A);
    await expect(a.leer('ciudad-arce')).resolves.toEqual(A);
  });
  it('dos parroquias no se pisan', async () => {
    const a = crearAlmacenObs(storeFalso());
    await a.guardar('ciudad-arce', A);
    await a.guardar('san-jose', B);
    await expect(a.leer('ciudad-arce')).resolves.toEqual(A);
    await expect(a.leer('san-jose')).resolves.toEqual(B);
  });
  it.each(['{', 'null', '[]', '{"ip":"1.2.3.4"}', '{"ip":"hola mundo","puerto":4455,"clave":null}', '{"ip":"1.2.3.4","puerto":0,"clave":null}', '{"ip":"1.2.3.4","puerto":4455,"clave":7}'])(
    'un dato ilegible (%p) es null',
    async (crudo) => {
      const s = storeFalso();
      s.mapa[llaveObs('ciudad-arce')] = crudo;
      await expect(crearAlmacenObs(s).leer('ciudad-arce')).resolves.toBeNull();
    },
  );
  it('borrar deja null', async () => {
    const a = crearAlmacenObs(storeFalso());
    await a.guardar('ciudad-arce', A);
    await a.borrar('ciudad-arce');
    await expect(a.leer('ciudad-arce')).resolves.toBeNull();
  });
  it('borrarTodo no deja nada de ninguna parroquia', async () => {
    const s = storeFalso();
    const a = crearAlmacenObs(s);
    await a.guardar('ciudad-arce', A);
    await a.guardar('san-jose', B);
    await a.borrarTodo();
    expect(s.mapa).toEqual({});
  });
});

describe('registrarControlObs (limpieza de cuentas)', () => {
  it('cerrar sesión borra la conexión de todas las parroquias', async () => {
    const a = crearAlmacenObs(storeFalso());
    await a.guardar('ciudad-arce', A);
    await a.guardar('san-jose', B);
    const l = crearLimpiezas();
    registrarControlObs(l, a);
    await expect(l.limpiar({ tipo: 'todo' })).resolves.toEqual({ 'control-obs': 'ok' });
    await expect(a.leer('ciudad-arce')).resolves.toBeNull();
    await expect(a.leer('san-jose')).resolves.toBeNull();
  });
  it('limpiar una parroquia borra solo la suya', async () => {
    const a = crearAlmacenObs(storeFalso());
    await a.guardar('ciudad-arce', A);
    await a.guardar('san-jose', B);
    const l = crearLimpiezas();
    registrarControlObs(l, a);
    await l.limpiar({ tipo: 'parroquia', parroquia: PARROQUIA });
    await expect(a.leer('ciudad-arce')).resolves.toBeNull();
    await expect(a.leer('san-jose')).resolves.toEqual(B);
  });
});
