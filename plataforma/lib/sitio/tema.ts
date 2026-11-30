// Modo claro/oscuro de la página de inicio. Sin elección guardada manda el sistema (CSS, prefers-color-scheme);
// con el botón se guarda la elección en el dispositivo y se pone en <html data-st-tema>.
export type Tema = 'claro' | 'oscuro';

export const CLAVE_TEMA = 'pev_sitio_tema';

/** El tema guardado, o null si lo guardado no es un tema. */
export function temaGuardado(valor: string | null): Tema | null {
  return valor === 'claro' || valor === 'oscuro' ? valor : null;
}

export function otroTema(t: Tema): Tema {
  return t === 'claro' ? 'oscuro' : 'claro';
}

/**
 * Guion que corre antes de pintar: si hay un tema guardado lo pone en <html>, para que la página no
 * parpadee con el otro modo. Si no se puede leer lo guardado (modo privado), no hace nada.
 */
export const GUION_TEMA = `try{var t=localStorage.getItem('${CLAVE_TEMA}');if(t==='claro'||t==='oscuro')document.documentElement.dataset.stTema=t}catch(e){}`;
