// YouTube como segundo destino. El servidor es fijo y no va a la base; la clave la guarda la
// parroquia. La clave es un secreto: aquí no se escribe en logs ni en errores.
import { limpiarClave } from './ajustes';
import type { AjustesCelular, ClaveDeParroquia } from './origen';

export const SERVIDOR_YOUTUBE = 'rtmps://a.rtmps.youtube.com/live2';

export interface AjustesYoutube {
  /** La parroquia tiene clave de YouTube guardada. */
  hay: boolean;
  /** Hay clave y el celular no la apagó (sin valor en el celular: encendido). */
  encendido: boolean;
  /** Vacía si no hay clave o está apagado. */
  url: string;
}

export function ajustesYoutube(g: { youtube: ClaveDeParroquia | null; celular: AjustesCelular }): AjustesYoutube {
  const clave = g.youtube ? limpiarClave(g.youtube.clave) : '';
  // Una clave vacía o con espacios por dentro no es válida: se trata como si no hubiera.
  if (clave === '' || /\s/.test(clave)) return { hay: false, encendido: false, url: '' };
  if (g.celular.youtube === false) return { hay: true, encendido: false, url: '' };
  return { hay: true, encendido: true, url: SERVIDOR_YOUTUBE + '/' + clave };
}
