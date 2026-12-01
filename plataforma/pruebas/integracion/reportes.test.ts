// Reportes de la transmisión: la tabla, sus permisos, sus revisiones, los 12 meses y el registro,
// contra el Supabase LOCAL con sesiones reales.
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { clienteAnonimo, clienteServicio, crearParroquia, crearUsuario, hacerAdmin, hacerMiembro, sufijo, type UsuarioPrueba } from './ayudas';

const servicio = clienteServicio();
const CLAVE = 'clave-de-prueba-123';

type Parroquia = { id: string; slug: string };
let A: Parroquia;
let B: Parroquia;
let a: UsuarioPrueba;
let b: UsuarioPrueba;
let x: UsuarioPrueba;

function fila(extra: Record<string, unknown> = {}) {
  return {
    id: randomUUID(),
    parroquia_id: A.id,
    transmitio: 'Ana',
    tipo: 'dominical',
    tipo_nombre: 'Misa dominical',
    empezo: '2026-11-29T16:58:00Z',
    termino: '2026-11-29T18:10:00Z',
    completo: true,
    resumen: { duracionSeg: 4320 },
    sucesos: [{ t: '2026-11-29T16:58:00Z', tipo: 'empezo' }],
    ...extra,
  };
}

const leer = async (id: string) => (await servicio.from('reportes').select('*').eq('id', id).maybeSingle()).data;
const registros = async (parroquia: string) =>
  (await servicio.from('registro').select('usuario_id, detalle').eq('parroquia_id', parroquia).eq('accion', 'borrar_reporte')).data ?? [];

beforeAll(async () => {
  A = await crearParroquia('rep-a');
  B = await crearParroquia('rep-b');
  a = await crearUsuario(`rep-a-${sufijo()}@prueba.local`, CLAVE);
  b = await crearUsuario(`rep-b-${sufijo()}@prueba.local`, CLAVE);
  x = await crearUsuario(`rep-x-${sufijo()}@prueba.local`, CLAVE);
  await hacerMiembro(A.id, a.id);
  await hacerMiembro(B.id, b.id);
  await hacerAdmin(x.id);
});

describe('reportes: insertar y leer', () => {
  it('un miembro lo inserta y lo lee; la base pone quién y cuándo se subió', async () => {
    const f = fila({ subido_en: '2020-01-01T00:00:00Z' });
    const { error } = await a.cliente.from('reportes').insert(f);
    expect(error).toBeNull();
    const { data } = await a.cliente.from('reportes').select('*').eq('id', f.id).single();
    expect(data!.usuario_id).toBe(a.id);
    expect(Date.now() - Date.parse(data!.subido_en)).toBeLessThan(60_000);
    expect(data!.sucesos).toEqual(f.sucesos);
  });

  it('mandar la cuenta de otra persona no la pone', async () => {
    const f = fila({ usuario_id: b.id });
    await a.cliente.from('reportes').insert(f);
    expect((await leer(f.id))?.usuario_id ?? a.id).toBe(a.id);
  });

  it('repetir el mismo id no da error, no duplica y no cambia nada', async () => {
    const f = fila();
    await a.cliente.from('reportes').upsert(f, { onConflict: 'id', ignoreDuplicates: true });
    const { data, error } = await a.cliente
      .from('reportes')
      .upsert({ ...f, tipo_nombre: 'Otra' }, { onConflict: 'id', ignoreDuplicates: true })
      .select('id');
    expect(error).toBeNull();
    expect(data).toEqual([]);
    expect((await leer(f.id))!.tipo_nombre).toBe('Misa dominical');
  });
});

describe('reportes: permisos', () => {
  it('otra parroquia no lee, no inserta y no borra; sin sesión, nada', async () => {
    const f = fila();
    await a.cliente.from('reportes').insert(f);
    for (const c of [b.cliente, clienteAnonimo()]) {
      const l = await c.from('reportes').select('id').eq('id', f.id);
      expect(l.data ?? []).toEqual([]);
      expect((await c.from('reportes').insert(fila())).error?.code).toBe('42501');
      await c.from('reportes').delete().eq('id', f.id);
      expect(await leer(f.id)).not.toBeNull();
    }
  });

  it('nadie lo cambia', async () => {
    const f = fila();
    await a.cliente.from('reportes').insert(f);
    for (const c of [a.cliente, x.cliente]) {
      await c.from('reportes').update({ tipo_nombre: 'Cambiado' }).eq('id', f.id);
      expect((await leer(f.id))!.tipo_nombre).toBe('Misa dominical');
    }
  });

  it('un administrador lee y borra los de cualquiera', async () => {
    const f = fila();
    await a.cliente.from('reportes').insert(f);
    expect((await x.cliente.from('reportes').select('id').eq('id', f.id)).data).toHaveLength(1);
    await x.cliente.from('reportes').delete().eq('id', f.id);
    expect(await leer(f.id)).toBeNull();
  });

  it('con la parroquia desactivada no se inserta', async () => {
    const C = await crearParroquia('rep-c');
    await hacerMiembro(C.id, a.id);
    await servicio.from('parroquias').update({ desactivada_en: new Date().toISOString() }).eq('id', C.id);
    expect((await a.cliente.from('reportes').insert(fila({ parroquia_id: C.id }))).error?.code).toBe('42501');
  });
});

describe('reportes: revisiones', () => {
  it.each([
    ['termina antes de empezar', { termino: '2026-11-29T16:57:59Z' }],
    ['dura más de 24 horas', { termino: '2026-11-30T16:58:01Z' }],
    ['sucesos que no es un arreglo', { sucesos: {} }],
    ['resumen que no es un objeto', { resumen: [] }],
    ['sucesos de más de 64 KB', { sucesos: [{ texto: 'x'.repeat(65_536) }] }],
    ['resumen de más de 4 KB', { resumen: { texto: 'x'.repeat(4_096) } }],
    ['un nombre de 81 letras', { transmitio: 'x'.repeat(81) }],
    ['un nombre de tipo vacío', { tipo_nombre: '' }],
  ])('rechaza: %s', async (_n, extra) => {
    expect((await a.cliente.from('reportes').insert(fila(extra))).error?.code).toBe('23514');
  });

  it('acepta un reporte grande pero dentro del tope, y sin nombre', async () => {
    const sucesos = Array.from({ length: 300 }, () => ({ t: '2026-11-29T16:58:00.000Z', tipo: 'titulo', texto: 'ñ'.repeat(40) }));
    expect((await a.cliente.from('reportes').insert(fila({ sucesos, transmitio: null }))).error).toBeNull();
  });
});

describe('reportes: 12 meses, registro y cuentas borradas', () => {
  it('al insertar se van los subidos hace más de 12 meses, sin anotarlo', async () => {
    const hace = (meses: number) => {
      const d = new Date();
      d.setMonth(d.getMonth() - meses);
      return d.toISOString();
    };
    // De uno en uno: el segundo insert ya purga el primero.
    const reciente = fila({ parroquia_id: B.id, subido_en: hace(11) });
    const viejo = fila({ parroquia_id: B.id, subido_en: hace(13) });
    for (const f of [reciente, viejo]) expect((await servicio.from('reportes').insert(f)).error).toBeNull();
    await a.cliente.from('reportes').insert(fila());
    expect(await leer(viejo.id)).toBeNull();
    expect(await leer(reciente.id)).not.toBeNull();
    expect(await registros(B.id)).toEqual([]);
  });

  it('borrar a mano deja una fila en el registro, con la fecha y sin el contenido', async () => {
    const C = await crearParroquia('rep-r');
    await hacerMiembro(C.id, a.id);
    // 04:00 UTC del 30 es todavía el 29 en El Salvador.
    const f = fila({ parroquia_id: C.id, empezo: '2026-11-30T04:00:00Z', termino: '2026-11-30T05:00:00Z' });
    await a.cliente.from('reportes').insert(f);
    await a.cliente.from('reportes').delete().eq('id', f.id);
    expect(await registros(C.id)).toEqual([{ usuario_id: a.id, detalle: { fecha: '2026-11-29' } }]);
  });

  it('borrar la parroquia no anota cada reporte', async () => {
    const C = await crearParroquia('rep-d');
    await hacerMiembro(C.id, a.id);
    await a.cliente.from('reportes').insert(fila({ parroquia_id: C.id }));
    expect((await servicio.from('parroquias').delete().eq('id', C.id)).error).toBeNull();
    expect(await registros(C.id)).toEqual([]);
  });

  it('borrar la cuenta que transmitió quita su nombre y deja el reporte', async () => {
    const z = await crearUsuario(`rep-z-${sufijo()}@prueba.local`, CLAVE);
    await hacerMiembro(A.id, z.id);
    const f = fila({ transmitio: 'Zoila' });
    expect((await z.cliente.from('reportes').insert(f)).error).toBeNull();
    expect((await servicio.auth.admin.deleteUser(z.id)).error).toBeNull();
    expect(await leer(f.id)).toMatchObject({ usuario_id: null, transmitio: null, tipo_nombre: 'Misa dominical' });
  });
});
