// El almacén de la semana en el celular (plan 3b, Tarea 11): la última semana bajada y los
// cambios hechos en la app que todavía no se subieron. Va en archivos privados (DatosApp.kt),
// `semana-<slug>` y `pendientes-<slug>`. Nunca lanza al leer: un archivo malo es «no hay».
import { esSlugValido } from '../plataforma/direcciones';
import { SEMANA, type Origen } from './nucleo';

export interface CacheSemana {
  version: 1;
  parroquiaId: string;
  desde: string;
  hasta: string;
  bajadaEn: string;
  fijas: unknown[];
  series: unknown[];
  transmisiones: unknown[];
  tipos: unknown;
}

export interface Pendiente {
  clave: string;
  fecha: string;
  hora: string;
  tipo: string;
  origen: Origen;
  fijaId: string | null;
  serieId: string | null;
  datos: Record<string, unknown>;
  editadoEn: string;
  rechazado: boolean;
  /** Se agregó en la app y todavía no está en la nube: hay que crearla. */
  nueva?: boolean;
}

export interface NativoDatos {
  leerDatosApp(nombre: string): Promise<string | null>;
  guardarDatosApp(nombre: string, texto: string): Promise<void>;
  borrarDatosApp(prefijo: string): Promise<void>;
}

export interface AlmacenSemana {
  leerCache(slug: string): Promise<CacheSemana | null>;
  guardarCache(slug: string, c: CacheSemana): Promise<void>;
  leerPendientes(slug: string): Promise<Pendiente[]>;
  /** Reemplaza el de esa clave, con la hora después de lo ya bajado (el reloj del celular puede atrasar). Si el anterior era `nueva`, este también: todavía hay que crearla. */
  guardarPendiente(slug: string, p: Pendiente): Promise<void>;
  /** Lo quita si sigue siendo el de `editadoEn`. Si se cambió mientras se subía, queda (y ya no es `nueva`: ya está en la nube; si se acaba de crear, `creadaEn` es la hora de la base y el cambio es posterior). */
  quitarPendiente(slug: string, clave: string, editadoEn: string, creadaEn?: string): Promise<void>;
  /** Lo marca si sigue siendo el de `editadoEn`. */
  marcarRechazado(slug: string, clave: string, editadoEn: string): Promise<void>;
  borrar(slug: string): Promise<void>;
  borrarTodo(): Promise<void>;
}

const esTexto = (v: unknown): v is string => typeof v === 'string' && v !== '';
const esTextoONulo = (v: unknown) => v === null || esTexto(v);

function nombre(prefijo: 'semana' | 'pendientes', slug: string): string {
  if (!esSlugValido(slug)) throw new Error('Parroquia inválida.');
  return `${prefijo}-${slug}`;
}

function cacheValida(v: unknown): v is CacheSemana {
  if (!v || typeof v !== 'object') return false;
  const c = v as Record<string, unknown>;
  return (
    c.version === 1 &&
    esTexto(c.parroquiaId) &&
    SEMANA.esFecha(c.desde) &&
    SEMANA.esFecha(c.hasta) &&
    esTexto(c.bajadaEn) &&
    Array.isArray(c.fijas) &&
    Array.isArray(c.series) &&
    Array.isArray(c.transmisiones)
  );
}

function pendienteValido(v: unknown): v is Pendiente {
  if (!v || typeof v !== 'object') return false;
  const p = v as Record<string, unknown>;
  return (
    esTexto(p.clave) &&
    SEMANA.esFecha(p.fecha) &&
    esTexto(p.hora) &&
    esTexto(p.tipo) &&
    (p.origen === 'fija' || p.origen === 'serie' || p.origen === 'unica') &&
    esTextoONulo(p.fijaId) &&
    esTextoONulo(p.serieId) &&
    !!p.datos && typeof p.datos === 'object' &&
    esTexto(p.editadoEn) &&
    typeof p.rechazado === 'boolean'
  );
}

function limpio(p: Pendiente): Pendiente {
  return {
    clave: p.clave,
    fecha: p.fecha,
    hora: p.hora,
    tipo: p.tipo,
    origen: p.origen,
    fijaId: p.fijaId,
    serieId: p.serieId,
    datos: SEMANA.limpiarDatos(p.datos),
    editadoEn: p.editadoEn,
    rechazado: p.rechazado === true,
    ...(p.nueva === true ? { nueva: true } : {}),
  };
}

/** La hora del cambio, siempre después de `actualizadoEn`: si no, la base lo tomaría por viejo y lo descartaría. */
function despuesDe(editadoEn: string, actualizadoEn: unknown): string {
  const piso = typeof actualizadoEn === 'string' ? Date.parse(actualizadoEn) : Number.NaN;
  return piso >= Date.parse(editadoEn) ? new Date(piso + 1).toISOString() : editadoEn;
}

export function crearAlmacenSemana(nativo: NativoDatos): AlmacenSemana {
  async function leerJson(n: string): Promise<unknown> {
    let texto: string | null;
    try {
      texto = await nativo.leerDatosApp(n);
    } catch {
      console.warn('semana: no se pudo leer');
      return null;
    }
    if (texto === null) return null;
    try {
      return JSON.parse(texto);
    } catch {
      return null;
    }
  }

  async function leerPendientes(slug: string): Promise<Pendiente[]> {
    const v = await leerJson(nombre('pendientes', slug));
    return Array.isArray(v) ? v.filter(pendienteValido).map(limpio) : [];
  }

  async function guardarPendientes(slug: string, lista: Pendiente[]): Promise<void> {
    await nativo.guardarDatosApp(nombre('pendientes', slug), JSON.stringify(lista.map(limpio)));
  }

  // Los cambios a la cola van uno tras otro: dos a la vez se pisarían.
  let turno: Promise<unknown> = Promise.resolve();
  function cambiar(slug: string, fn: (lista: Pendiente[]) => Pendiente[]): Promise<void> {
    const p = turno.then(async () => guardarPendientes(slug, fn(await leerPendientes(slug))));
    turno = p.catch(() => undefined);
    return p;
  }

  async function leerCache(slug: string): Promise<CacheSemana | null> {
    const v = await leerJson(nombre('semana', slug));
    return cacheValida(v) ? v : null;
  }

  return {
    leerCache,
    async guardarCache(slug, c) {
      await nativo.guardarDatosApp(nombre('semana', slug), JSON.stringify(c));
    },
    leerPendientes,
    async guardarPendiente(slug, p) {
      const filas = ((await leerCache(slug))?.transmisiones ?? []) as Array<{ clave?: unknown; actualizado_en?: unknown } | null>;
      const editadoEn = despuesDe(p.editadoEn, filas.find((f) => f?.clave === p.clave)?.actualizado_en);
      await cambiar(slug, (lista) => {
        const nueva = p.nueva === true || lista.some((x) => x.clave === p.clave && x.nueva === true);
        return [...lista.filter((x) => x.clave !== p.clave), { ...p, editadoEn, nueva }];
      });
    },
    async quitarPendiente(slug, clave, editadoEn, creadaEn) {
      await cambiar(slug, (lista) =>
        lista
          .filter((x) => !(x.clave === clave && x.editadoEn === editadoEn))
          .map((x) => (x.clave === clave ? { ...x, nueva: false, editadoEn: despuesDe(x.editadoEn, creadaEn) } : x)),
      );
    },
    async marcarRechazado(slug, clave, editadoEn) {
      await cambiar(slug, (lista) => lista.map((x) => (x.clave === clave && x.editadoEn === editadoEn ? { ...x, rechazado: true } : x)));
    },
    async borrar(slug) {
      // Sin «-» al final, DatosApp borra el nombre exacto.
      await nativo.borrarDatosApp(nombre('semana', slug));
      await nativo.borrarDatosApp(nombre('pendientes', slug));
    },
    async borrarTodo() {
      await nativo.borrarDatosApp('semana-');
      await nativo.borrarDatosApp('pendientes-');
    },
  };
}

// El módulo nativo se pide al usarlo: así importar este archivo en jest no lo carga.
function transmisor(): NativoDatos {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../../modules/transmisor') as NativoDatos;
}

export const almacenSemana = crearAlmacenSemana({
  leerDatosApp: (n) => transmisor().leerDatosApp(n),
  guardarDatosApp: (n, t) => transmisor().guardarDatosApp(n, t),
  borrarDatosApp: (p) => transmisor().borrarDatosApp(p),
});
