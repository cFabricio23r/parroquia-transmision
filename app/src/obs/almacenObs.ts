// La conexión con el OBS de la PC, guardada por parroquia en expo-secure-store. Lleva la
// contraseña de OBS, que es un secreto: nunca se escribe en logs ni sale de este celular.
import * as SecureStore from 'expo-secure-store';
import { esSlugValido } from '../plataforma/direcciones';
import type { Limpiezas } from '../sincronizar/sincronizar';
import { Conexion, validarManual } from './protocolo';

export interface AlmacenObs {
  /** Un dato ilegible es null. */
  leer(slug: string): Promise<Conexion | null>;
  guardar(slug: string, c: Conexion): Promise<void>;
  borrar(slug: string): Promise<void>;
  /** Cierre de sesión: la conexión de todas las parroquias, y el índice. */
  borrarTodo(): Promise<void>;
}
type Store = {
  getItemAsync(k: string): Promise<string | null>;
  setItemAsync(k: string, v: string): Promise<void>;
  deleteItemAsync(k: string): Promise<void>;
};

const INDICE = 'pev_app_obs_slugs_v1';

export const llaveObs = (slug: string): string => {
  if (!esSlugValido(slug)) throw new Error('Parroquia inválida.');
  return 'pev_app_obs_' + slug + '_v1';
};

function json(crudo: string | null): unknown {
  if (!crudo) return null;
  try {
    return JSON.parse(crudo);
  } catch {
    return null;
  }
}

function leerConexion(x: unknown): Conexion | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const { ip, puerto, clave } = x as Record<string, unknown>;
  if (typeof ip !== 'string' || typeof puerto !== 'number' || !(clave === null || typeof clave === 'string')) return null;
  const c = validarManual(ip, String(puerto), clave ?? '');
  return 'error' in c ? null : c;
}

export function crearAlmacenObs(store: Store): AlmacenObs {
  async function indice(): Promise<string[]> {
    const x = json(await store.getItemAsync(INDICE));
    return Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string' && esSlugValido(s)) : [];
  }
  return {
    async leer(slug) {
      return leerConexion(json(await store.getItemAsync(llaveObs(slug))));
    },
    async guardar(slug, c) {
      const llave = llaveObs(slug);
      const i = await indice();
      if (!i.includes(slug)) await store.setItemAsync(INDICE, JSON.stringify([...i, slug]));
      await store.setItemAsync(llave, JSON.stringify({ ip: c.ip, puerto: c.puerto, clave: c.clave }));
    },
    async borrar(slug) {
      await store.deleteItemAsync(llaveObs(slug));
      const i = await indice();
      if (i.includes(slug)) await store.setItemAsync(INDICE, JSON.stringify(i.filter((s) => s !== slug)));
    },
    async borrarTodo() {
      for (const slug of await indice()) await store.deleteItemAsync(llaveObs(slug));
      await store.deleteItemAsync(INDICE);
    },
  };
}

/** La limpieza de cuentas (cerrar sesión, cambiar de dueño o de parroquia) borra la conexión con OBS. */
export function registrarControlObs(l: Limpiezas, a: Pick<AlmacenObs, 'borrar' | 'borrarTodo'>): void {
  l.registrar('control-obs', (alcance) => (alcance.tipo === 'parroquia' ? a.borrar(alcance.parroquia.slug) : a.borrarTodo()));
}

export const almacenObs: AlmacenObs = crearAlmacenObs(SecureStore);
