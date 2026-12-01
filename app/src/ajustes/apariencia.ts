// La apariencia de la app (oscuro, claro o la del sistema). No es de una parroquia: es de este celular, y
// no se borra al cerrar sesión.
import * as SecureStore from 'expo-secure-store';

export type Apariencia = 'oscuro' | 'claro' | 'sistema';
export const LLAVE_APARIENCIA = 'pev_app_apariencia_v1';

type Store = { getItemAsync(k: string): Promise<string | null>; setItemAsync(k: string, v: string): Promise<void> };

/** Un valor que no se conoce es «sistema». */
export const aparienciaValida = (x: unknown): Apariencia => (x === 'oscuro' || x === 'claro' ? x : 'sistema');

/** El modo que se ve; sin dato del sistema, oscuro. */
export const temaDe = (a: Apariencia, sistema: string | null | undefined): 'oscuro' | 'claro' =>
  a === 'sistema' ? (sistema === 'light' ? 'claro' : 'oscuro') : a;

export async function leerApariencia(store: Store = SecureStore): Promise<Apariencia> {
  try {
    return aparienciaValida(await store.getItemAsync(LLAVE_APARIENCIA));
  } catch {
    return 'sistema';
  }
}

export const guardarApariencia = (a: Apariencia, store: Store = SecureStore): Promise<void> => store.setItemAsync(LLAVE_APARIENCIA, a);
