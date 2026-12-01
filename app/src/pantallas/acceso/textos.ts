/**
 * Textos de las pantallas de acceso: los de los tableros P-entrar, P-revisa-correo, P-elegir y
 * P-aviso-sin-acceso. Los mensajes de error son los de siempre: no dicen qué dato falló.
 */
import { formatoHora } from '../../estado/formato';
import type { ErrorSupabase } from '../../supabase/cliente';

export const TEXTOS = {
  entrar: {
    lema: 'Transmite la misa desde tu celular',
    correo: 'Correo',
    contrasena: 'Contraseña',
    ver: 'Mostrar',
    esconder: 'Ocultar',
    mostrar: 'Mostrar contraseña',
    ocultar: 'Ocultar contraseña',
    olvide: '¿Olvidaste tu contraseña?',
    boton: 'Entrar',
    ocupado: 'Entrando…',
    correoVacio: 'Escribe tu correo para recibir el enlace.',
    pie: 'Solo entran las personas que tu parroquia invitó. ¿Aún no tienes contraseña? Abre el enlace del correo de invitación.',
  },
  olvide: {
    volverAtras: 'Volver',
    titulo: 'Revisa tu correo',
    // Va el correo entre las dos partes. No afirma que la cuenta exista.
    antes: 'Si ',
    despues: ' tiene una cuenta, le llegó un enlace para crear una contraseña nueva.',
    vence: 'El enlace vence en 1 hora y sirve una sola vez.',
    spam: 'Si no llega en 5 minutos, mira en Spam o Promociones.',
    navegador: 'El enlace se abre en el navegador. Después vuelve a la app y entra.',
    volver: 'Volver a entrar',
    reenviar: 'Reenviar el enlace',
  },
  elegir: {
    titulo: '¿Desde qué parroquia\nvas a transmitir?',
    grupo: 'Parroquias',
    continuar: 'Continuar',
    sinRed: 'Para elegir la parroquia la primera vez se necesita internet.',
    reintentar: 'Reintentar',
  },
  sinAcceso: {
    cuerpo:
      'La parroquia quitó tu acceso o desactivó la cuenta. Si crees que es un error, habla con el coordinador de tu parroquia.',
    elegir: 'Elegir otra parroquia',
    cerrar: 'Cerrar sesión',
  },
  cerrarSesion: {
    titulo: '¿Cerrar sesión?',
    cuerpo: 'Para volver a entrar se necesita internet.',
    cancelar: 'Cancelar',
    cerrar: 'Cerrar sesión',
  },
  reporteSinSubir: {
    titulo: 'Hay un reporte sin subir',
    cuerpo: 'Si cierras sesión, se pierde.',
    subiendo: 'Subiendo el reporte…',
    cancelar: 'Cancelar',
    volver: 'Volver',
    cerrar: 'Cerrar sesión igual',
  },
  sinParroquias: {
    titulo: 'Todavía no tienes una parroquia para transmitir',
    cuerpo: 'Pídele a la Pastoral de Comunicaciones que te asigne una.',
  },
} as const;

/** El error de «Entrar». Los dos primeros son `MENSAJES_ACCESO` de la plataforma. */
export function mensajeEntrar(e: ErrorSupabase): string {
  switch (e.tipo) {
    case 'incorrectos':
      return 'El correo o la contraseña no coinciden. Revísalos, o crea una contraseña nueva.';
    case 'muchos-intentos':
      return 'Probaste muchas veces seguidas. Espera unos minutos y vuelve a intentar.';
    case 'sin-conexion':
      return 'Para entrar la primera vez se necesita internet.';
    default:
      return 'No se pudo entrar. Intenta de nuevo en un momento.';
  }
}

export function textoOlvide(correo: string): string {
  return TEXTOS.olvide.antes + correo + TEXTOS.olvide.despues;
}

export function textoReenviado(cuando: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `Enlace reenviado a las ${formatoHora(dos(cuando.getHours()) + ':' + dos(cuando.getMinutes()))}`;
}

export function textoElegir(cuantas: number): string {
  return `Tienes acceso a ${cuantas} ${cuantas === 1 ? 'parroquia' : 'parroquias'}. Puedes cambiarla después en Ajustes.`;
}

export function textoContinuar(nombre: string | null): string {
  return nombre ? `${TEXTOS.elegir.continuar} con ${nombre}` : TEXTOS.elegir.continuar;
}

export function textoSinAcceso(nombre: string): string {
  return `Ya no tienes acceso a ${nombre}`;
}

export function textoConfig(variable: string): string {
  return `La app está mal armada: falta ${variable}.`;
}
