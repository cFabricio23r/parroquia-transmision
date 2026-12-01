// Agregar a la semana y editar desde el panel de OBS y desde la app, con el código real de los dos
// (vicaria/semana-panel.js y app/src/semana/sincronizar.ts) contra el Supabase LOCAL y sus reglas.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { clienteAnonimo, clienteServicio, crearParroquia, crearUsuario, hacerMiembro, sufijo, type UsuarioPrueba } from './ayudas';

// La app se carga por su ruta y sin tipos: son dos paquetes, y el build de la plataforma no tiene que revisar los de ella.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const deLaApp = (archivo: string): Promise<any> => import(/* @vite-ignore */ resolve(__dirname, '../../../app/src', archivo));
const { crearAlmacenSemana } = await deLaApp('semana/almacen.ts');
const { SEMANA } = await deLaApp('semana/nucleo.ts');
const { itemsHasta, transmisionNueva } = await deLaApp('semana/pendientes.ts');
const { crearTareaSemana, fechaLocal } = await deLaApp('semana/sincronizar.ts');
const { crearClienteSupabase } = await deLaApp('supabase/cliente.ts');

const { cargar } = createRequire(import.meta.url)(resolve(__dirname, '../../../pruebas/vicaria/cargar.js'));

const url = process.env.SUPABASE_URL ?? '';
const clavePublica = process.env.SUPABASE_PUBLISHABLE_KEY ?? '';
const servicio = clienteServicio();
const HOY = fechaLocal(new Date());
const UNA_HORA = 3_600_000;

type Pendiente = { clave: string };
type Sesion = { access: string; refresh: string };
type Red = (u: string, init: RequestInit) => 'normal' | 'sin-red' | 'sin-respuesta';

let A: { id: string; slug: string };
let ua: UsuarioPrueba;
let sA: Sesion;
let sB: Sesion;
let claveFija: string;

async function sesionDe(u: UsuarioPrueba): Promise<Sesion> {
  const { data } = await u.cliente.auth.getSession();
  return { access: data.session!.access_token, refresh: data.session!.refresh_token };
}

/** `fetch` real; `red` dice si un pedido no llega, o llega y se pierde la respuesta. */
function conRed(red: { modo: Red }): typeof fetch {
  return (async (u: string, init: RequestInit) => {
    const modo = red.modo(u, init);
    if (modo === 'sin-red') throw new Error('sin red');
    const r = await fetch(u, init);
    if (modo === 'sin-respuesta') throw new Error('se perdió la respuesta');
    return r;
  }) as typeof fetch;
}

/** El pedido que crea llega, pero ahí se corta la red: ni su respuesta ni nada más. */
function seCortaAlCrear(): Red {
  let cortada = false;
  return (_u, i) => {
    if (cortada) return 'sin-red';
    if (i.method !== 'POST') return 'normal';
    cortada = true;
    return 'sin-respuesta';
  };
}

interface Aparato {
  /** Agrega una dominical de hoy con ese celebrante; devuelve su clave. */
  agregar(celebrante: string): Promise<string>;
  cambiar(clave: string, celebrante: string): Promise<void>;
  sincronizar(): Promise<void>;
  cola(): Promise<Pendiente[]>;
  /** El celebrante que se ve en la lista, o null si la transmisión no está. */
  ve(clave: string): Promise<string | null>;
  red: { modo: Red };
}

const CONFIG = (slug: string) => ({
  esquema: 1, version: 1, publicado: '2026-11-07T12:00:00Z', slug, nombre: 'Parroquia de prueba', lugar: 'Un lugar',
  colores: { principal: '#1155a4', oscuro: '#0c3562' },
  logos: { blanco: { src: 'medios/logo-blanco.png', alt: 'Logo' } },
  fachada: { src: 'medios/fachada.jpg', alt: 'Fachada' },
  patrono: { nombre: 'San Juan', corto: 'San Juan' },
  fiesta: { dia: 19, mes: 3 },
});

/** El panel de OBS. `atraso`: cuánto atrasa el reloj de la PC, en ms. */
function obs(s: Sesion, atraso = 0): Aparato {
  const red = { modo: (() => 'normal') as Red };
  const Reloj = class extends Date {
    static now() {
      return new Date().getTime() - atraso;
    }
  };
  const c = cargar(
    ['parroquia.js', 'tipos.js', 'comun.js', 'nube-cliente.js', 'semana-sync.js', 'semana.js', 'semana-panel.js'],
    {
      [`pev_${A.slug}_config_v1`]: JSON.stringify(CONFIG(A.slug)),
      [`pev_${A.slug}_sesion_nube_v1`]: JSON.stringify({ ...s, vence: new Date().getTime() + UNA_HORA }),
    },
    {
      location: { pathname: `/${A.slug}/panel.html` }, fetch: conRed(red), NUBE: { url, clavePublica },
      AbortController, Date: Reloj, setTimeout, clearTimeout,
    },
  );
  const item = (clave: string) => {
    const { hoy, proximos } = c.itemsSemanaPanel(c.leerSemanaPanel() ?? { fijas: [], series: [], transmisiones: [] }, HOY);
    return [...hoy, ...proximos].find((i: { clave: string }) => i.clave === clave);
  };
  return {
    red,
    async agregar(celebrante) {
      return c.agregarSemanaPanel({ tipo: 'dominical', celebrante }, HOY, '19:00').clave;
    },
    async cambiar(clave, celebrante) {
      const i = item(clave);
      const uso = c.leerEnUsoPanel();
      if (!uso || uso.clave !== clave) c.ponerEnUsoPanel(i, SEMANA.tipoDeClave(c.tiposSemanaPanel(), i.tipo), { tipo: i.tipo });
      expect(c.anotarCambioPanel({ tipo: i.tipo, celebrante })).toBe('guardado');
    },
    async sincronizar() {
      await c.sincronizarSemana();
    },
    async cola() {
      return JSON.parse(JSON.stringify(c.leerPendientesSemana()));
    },
    async ve(clave) {
      const i = item(clave);
      return i ? (i.datos.celebrante ?? '') : null;
    },
  };
}

/** La app. */
function app(s: Sesion, atraso = 0): Aparato {
  const red = { modo: (() => 'normal') as Red };
  const archivos = new Map<string, string>();
  const almacen = crearAlmacenSemana({
    leerDatosApp: async (n: string) => archivos.get(n) ?? null,
    guardarDatosApp: async (n: string, t: string) => void archivos.set(n, t),
    borrarDatosApp: async (n: string) => void archivos.delete(n),
  });
  const sinConfig = (async () => {
    throw new Error('sin config');
  }) as never;
  const tarea = crearTareaSemana({ origen: 'https://prueba.test', fetch: sinConfig, almacen });
  const cliente = crearClienteSupabase({ url, clavePublica, fetch: conRed(red) });
  const ahora = () => new Date(Date.now() - atraso);
  const item = async (clave: string) => {
    const cache = (await almacen.leerCache(A.slug)) ?? { fijas: [], series: [], transmisiones: [] };
    return itemsHasta(HOY, cache, await almacen.leerPendientes(A.slug)).find((i: { clave: string }) => i.clave === clave);
  };
  return {
    red,
    async agregar(celebrante) {
      const { item: i, pendiente } = transmisionNueva({ fecha: HOY, hora: '19:00', tipo: 'dominical', datos: { celebrante } }, ahora());
      await almacen.guardarPendiente(A.slug, pendiente);
      return i.clave;
    },
    async cambiar(clave, celebrante) {
      const i = (await item(clave))!;
      await almacen.guardarPendiente(A.slug, {
        clave, fecha: i.fecha, hora: i.hora, tipo: i.tipo, origen: i.origen, fijaId: i.fijaId, serieId: i.serieId,
        datos: { celebrante }, editadoEn: ahora().toISOString(), rechazado: false,
      });
    },
    async sincronizar() {
      const sesion = { accessToken: s.access, refreshToken: s.refresh, expiraEn: 0, usuarioId: 'x', correo: 'x' };
      // Si la bajada falla, la tarea lanza: el sincronizador la vuelve a correr después.
      await tarea({
        parroquia: { id: A.id, slug: A.slug },
        cliente,
        sesion: { conSesion: (fn: (x: typeof sesion) => unknown) => fn(sesion) },
        enVivo: () => false,
        sigueElegida: () => true,
      } as never).catch(() => undefined);
    },
    cola: () => almacen.leerPendientes(A.slug),
    async ve(clave) {
      const i = await item(clave);
      return i ? String(i.datos.celebrante ?? '') : null;
    },
  };
}

async function fila(clave: string) {
  const { data, error } = await servicio.from('transmisiones').select('*').eq('parroquia_id', A.id).eq('clave', clave);
  expect(error).toBeNull();
  return data!.length ? data![0] : null;
}

async function borrarEnLaWeb(clave: string) {
  const { data, error } = await ua.cliente.from('transmisiones').delete().eq('parroquia_id', A.id).eq('clave', clave).select('id');
  expect(error).toBeNull();
  expect(data).toHaveLength(1);
}

beforeAll(async () => {
  A = await crearParroquia('cli');
  ua = await crearUsuario(`cli-a-${sufijo()}@prueba.local`, 'clave-de-prueba-123');
  const ub = await crearUsuario(`cli-b-${sufijo()}@prueba.local`, 'clave-de-prueba-123');
  await hacerMiembro(A.id, ua.id);
  sA = await sesionDe(ua);
  sB = await sesionDe(ub);
  const r = await servicio.from('transmisiones_fijas').insert({
    parroquia_id: A.id, dia_semana: new Date().getDay() || 7, hora: '18:00', tipo: 'dominical', datos: { facebook: { titulo: 'De la fija' } },
  }).select('id').single();
  expect(r.error).toBeNull();
  claveFija = `fija:${r.data!.id}:${HOY}`;
}, 60_000);

describe.each([['el panel de OBS', obs], ['la app', app]] as const)('%s', (_n, aparato) => {
  it('agrega, la ven los otros, y lo que se cambia después se guarda', async () => {
    const x = aparato(sA);
    const clave = await x.agregar('P. Uno');
    await x.sincronizar();
    expect(await x.cola()).toEqual([]);
    expect(await fila(clave)).toMatchObject({ origen: 'unica', hora: '19:00', datos: { celebrante: 'P. Uno' }, actualizado_por: ua.id });
    for (const otro of [obs(sA), app(sA)]) {
      await otro.sincronizar();
      expect(await otro.ve(clave)).toBe('P. Uno');
    }
    await x.cambiar(clave, 'P. Dos');
    await x.sincronizar();
    expect((await fila(clave))!.datos).toEqual({ celebrante: 'P. Dos' });
    expect(await x.ve(clave)).toBe('P. Dos');
  });

  it('con el reloj atrasado una hora, agregar y editar también se guardan', async () => {
    const x = aparato(sA, UNA_HORA);
    const clave = await x.agregar('P. Uno');
    await x.sincronizar();
    await x.cambiar(clave, 'P. Dos');
    await x.sincronizar();
    expect(await x.cola()).toEqual([]);
    expect((await fila(clave))!.datos).toEqual({ celebrante: 'P. Dos' });
  });

  it('sin red queda en la cola; al volver sube', async () => {
    const x = aparato(sA);
    x.red.modo = () => 'sin-red';
    const clave = await x.agregar('P. Uno');
    await x.sincronizar();
    expect(await fila(clave)).toBeNull();
    expect(await x.cola()).toHaveLength(1);
    x.red.modo = () => 'normal';
    await x.sincronizar();
    expect((await fila(clave))!.datos).toEqual({ celebrante: 'P. Uno' });
    expect(await x.cola()).toEqual([]);
  });

  it('se pierde la respuesta al crear: reintentar no duplica', async () => {
    const x = aparato(sA);
    const clave = await x.agregar('P. Uno');
    x.red.modo = seCortaAlCrear();
    await x.sincronizar();
    expect(await fila(clave)).not.toBeNull();
    expect(await x.cola()).toHaveLength(1);
    x.red.modo = () => 'normal';
    await x.sincronizar();
    expect(await x.cola()).toEqual([]);
    expect((await fila(clave))!.datos).toEqual({ celebrante: 'P. Uno' });
  });

  it('se pierde la respuesta al crear y la borran en la web: no vuelve a aparecer', async () => {
    const x = aparato(sA);
    const clave = await x.agregar('P. Uno');
    x.red.modo = seCortaAlCrear();
    await x.sincronizar();
    await borrarEnLaWeb(clave);
    x.red.modo = () => 'normal';
    await x.sincronizar();
    expect(await fila(clave)).toBeNull();
    expect(await x.cola()).toEqual([]);
    expect(await x.ve(clave)).toBeNull();
  });

  it('borrada en la web: el cambio hecho aquí no la revive y sale de la cola', async () => {
    const x = aparato(sA);
    const clave = await x.agregar('P. Uno');
    await x.sincronizar();
    await borrarEnLaWeb(clave);
    await x.cambiar(clave, 'P. Dos');
    await x.sincronizar();
    expect(await fila(clave)).toBeNull();
    expect(await x.cola()).toEqual([]);
    expect(await x.ve(clave)).toBeNull();
  });

  it('gana lo último: un cambio hecho antes que el de la web no lo pisa', async () => {
    const x = aparato(sA, UNA_HORA);
    const clave = await x.agregar('P. Uno');
    await x.sincronizar();
    await x.cambiar(clave, 'P. Viejo');
    await new Promise((r) => setTimeout(r, 50));
    const r = await ua.cliente.from('transmisiones')
      .update({ datos: { celebrante: 'P. Web' }, actualizado_desde: 'web' }).eq('parroquia_id', A.id).eq('clave', clave);
    expect(r.error).toBeNull();
    await x.sincronizar();
    expect((await fila(clave))!.datos).toEqual({ celebrante: 'P. Web' });
    expect(await x.cola()).toEqual([]);
    expect(await x.ve(clave)).toBe('P. Web');
  });

  it('un día de una fija: se edita y conserva lo de Facebook', async () => {
    await servicio.from('transmisiones').delete().eq('parroquia_id', A.id).eq('clave', claveFija);
    const x = aparato(sA);
    await x.sincronizar();
    for (const celebrante of ['P. Fija', 'P. Otro']) {
      await x.cambiar(claveFija, celebrante);
      await x.sincronizar();
      expect(await x.cola()).toEqual([]);
      expect((await fila(claveFija))!.datos).toEqual({ celebrante, facebook: { titulo: 'De la fija' } });
    }
  });

  it('la cuenta de otra parroquia no crea nada, y la cola queda', async () => {
    const x = aparato(sB);
    const clave = await x.agregar('P. Ajeno');
    await x.sincronizar();
    expect(await fila(clave)).toBeNull();
    expect(await x.cola()).toHaveLength(1);
  });
});

it('sin cuenta no se lee nada', async () => {
  const { data, error } = await clienteAnonimo().from('transmisiones').select('id').eq('parroquia_id', A.id);
  expect(error !== null || data!.length === 0).toBe(true);
});

it('lo borrado se recuerda sin que nadie pueda leerlo ni tocarlo, y se olvida a los 60 días', async () => {
  const x = obs(sA);
  const clave = await x.agregar('P. Uno');
  await x.sincronizar();
  const creada = await fila(clave);
  await borrarEnLaWeb(clave);
  expect((await ua.cliente.from('transmisiones_borradas').select('clave')).error).not.toBeNull();
  expect((await ua.cliente.from('transmisiones_borradas').delete().eq('clave', clave)).error).not.toBeNull();
  const otraVez = () => ua.cliente.from('transmisiones').insert({ ...creada, actualizado_desde: 'web' }).select('id');
  expect((await otraVez()).data ?? []).toEqual([]);
  expect(await fila(clave)).toBeNull();
  const vieja = new Date(Date.now() - 61 * 24 * UNA_HORA).toISOString();
  expect((await servicio.from('transmisiones_borradas').update({ en: vieja }).eq('clave', clave)).error).toBeNull();
  const y = await x.agregar('P. Dos');
  await x.sincronizar();
  await borrarEnLaWeb(y);
  const { data } = await servicio.from('transmisiones_borradas').select('clave').eq('parroquia_id', A.id);
  expect(data!.map((d) => d.clave)).not.toContain(clave);
  expect(data!.map((d) => d.clave)).toContain(y);
});
