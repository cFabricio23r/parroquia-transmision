import { TEXTOS, mensajeEntrar, textoConfig, textoContinuar, textoElegir, textoOlvide, textoReenviado, textoSinAcceso } from './textos';

describe('mensajeEntrar', () => {
  it('correo o contraseña mal', () => {
    expect(mensajeEntrar({ tipo: 'incorrectos' })).toBe(
      'El correo o la contraseña no coinciden. Revísalos, o crea una contraseña nueva.',
    );
  });
  it('muchos intentos', () => {
    expect(mensajeEntrar({ tipo: 'muchos-intentos' })).toBe(
      'Probaste muchas veces seguidas. Espera unos minutos y vuelve a intentar.',
    );
  });
  it('sin conexión, la primera vez', () => {
    expect(mensajeEntrar({ tipo: 'sin-conexion' })).toBe('Para entrar la primera vez se necesita internet.');
  });
  it('lo demás', () => {
    const otro = 'No se pudo entrar. Intenta de nuevo en un momento.';
    expect(mensajeEntrar({ tipo: 'servidor', estado: 500 })).toBe(otro);
    expect(mensajeEntrar({ tipo: 'permiso' })).toBe(otro);
    expect(mensajeEntrar({ tipo: 'sesion-invalida' })).toBe(otro);
  });
});

describe('TEXTOS', () => {
  it('Entrar, palabra por palabra', () => {
    const t = Object.values(TEXTOS.entrar);
    for (const s of [
      'Transmite la misa desde tu celular',
      'Correo',
      'Contraseña',
      'Mostrar',
      '¿Olvidaste tu contraseña?',
      'Entrar',
      'Escribe tu correo para recibir el enlace.',
      'Solo entran las personas que tu parroquia invitó. ¿Aún no tienes contraseña? Abre el enlace del correo de invitación.',
    ]) {
      expect(t).toContain(s);
    }
  });

  it('Revisa tu correo: no afirma que la cuenta exista', () => {
    const t = Object.values(TEXTOS.olvide);
    for (const s of [
      'Revisa tu correo',
      'El enlace vence en 1 hora y sirve una sola vez.',
      'Si no llega en 5 minutos, mira en Spam o Promociones.',
      'El enlace se abre en el navegador. Después vuelve a la app y entra.',
      'Volver a entrar',
      'Reenviar el enlace',
    ]) {
      expect(t).toContain(s);
    }
    expect(textoOlvide('a@b.c')).toBe('Si a@b.c tiene una cuenta, le llegó un enlace para crear una contraseña nueva.');
    expect(textoReenviado(new Date(2026, 10, 29, 7, 41))).toBe('Enlace reenviado a las 7:41 a. m.');
  });

  it('Elegir', () => {
    const t = Object.values(TEXTOS.elegir);
    for (const s of [
      '¿Desde qué parroquia\nvas a transmitir?',
      'Continuar',
      'Para elegir la parroquia la primera vez se necesita internet.',
      'Reintentar',
    ]) {
      expect(t).toContain(s);
    }
    expect(textoElegir(3)).toBe('Tienes acceso a 3 parroquias. Puedes cambiarla después en Ajustes.');
    expect(textoElegir(1)).toBe('Tienes acceso a 1 parroquia. Puedes cambiarla después en Ajustes.');
    expect(textoContinuar('San José')).toBe('Continuar con San José');
    expect(textoContinuar(null)).toBe('Continuar');
  });

  it('Sin acceso y sin parroquias', () => {
    expect(textoSinAcceso('San José')).toBe('Ya no tienes acceso a San José');
    expect(TEXTOS.sinAcceso.cuerpo).toBe(
      'La parroquia quitó tu acceso o desactivó la cuenta. Si crees que es un error, habla con el coordinador de tu parroquia.',
    );
    expect(TEXTOS.sinAcceso.elegir).toBe('Elegir otra parroquia');
    expect(TEXTOS.sinAcceso.cerrar).toBe('Cerrar sesión');
    expect(TEXTOS.sinParroquias.titulo).toBe('Todavía no tienes una parroquia para transmitir');
    expect(TEXTOS.sinParroquias.cuerpo).toBe('Pídele a la Pastoral de Comunicaciones que te asigne una.');
    expect(TEXTOS.cerrarSesion).toEqual({
      titulo: '¿Cerrar sesión?',
      cuerpo: 'Para volver a entrar se necesita internet.',
      cancelar: 'Cancelar',
      cerrar: 'Cerrar sesión',
    });
    expect(textoConfig('EXPO_PUBLIC_SUPABASE_URL')).toBe('La app está mal armada: falta EXPO_PUBLIC_SUPABASE_URL.');
  });
});
