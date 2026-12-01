import {
  DURACION_ANIMACION_MS,
  ESPERA_MAXIMA_MS,
  SALIDA_MS,
  TRAMOS,
  animacionTerminada,
  fasePortada,
} from './portada';

describe('fasePortada', () => {
  const base = { fuentesListas: true, panelCargado: true, animacionTerminada: true, vencida: false };

  test('sin las fuentes queda el splash del sistema', () => {
    expect(fasePortada({ ...base, fuentesListas: false, panelCargado: false, animacionTerminada: false })).toBe(
      'nativo',
    );
    // Aunque el panel haya cargado: la portada de React necesita la letra.
    expect(fasePortada({ ...base, fuentesListas: false })).toBe('nativo');
  });

  test('con el panel cargando se ve la portada, aunque la animación ya haya terminado', () => {
    expect(fasePortada({ ...base, panelCargado: false })).toBe('portada');
  });

  test('con el panel cargado y la animación corriendo sigue la portada', () => {
    expect(fasePortada({ ...base, animacionTerminada: false })).toBe('portada');
  });

  test('se oculta cuando la animación terminó (o se tocó) y además la app ya cargó', () => {
    expect(fasePortada(base)).toBe('app');
  });

  test('pasada la espera máxima se ve la app aunque falte algo', () => {
    expect(
      fasePortada({ fuentesListas: false, panelCargado: false, animacionTerminada: false, vencida: true }),
    ).toBe('app');
    expect(fasePortada({ ...base, panelCargado: false, animacionTerminada: false, vencida: true })).toBe('app');
  });

  test('la espera máxima es corta (unos segundos) y deja terminar la animación', () => {
    expect(ESPERA_MAXIMA_MS).toBeGreaterThanOrEqual(2000);
    expect(ESPERA_MAXIMA_MS).toBeLessThanOrEqual(5000);
    expect(ESPERA_MAXIMA_MS).toBeGreaterThan(DURACION_ANIMACION_MS + SALIDA_MS);
  });
});

describe('animacionTerminada', () => {
  const sinTocar = { tocada: false, reducirMovimiento: false };

  test('la animación dura 1200 ms y con la salida, 1400', () => {
    expect(DURACION_ANIMACION_MS).toBe(1200);
    expect(DURACION_ANIMACION_MS + SALIDA_MS).toBe(1400);
    expect(animacionTerminada({ ...sinTocar, transcurridoMs: 0 })).toBe(false);
    expect(animacionTerminada({ ...sinTocar, transcurridoMs: 1199 })).toBe(false);
    expect(animacionTerminada({ ...sinTocar, transcurridoMs: 1200 })).toBe(true);
    expect(animacionTerminada({ ...sinTocar, transcurridoMs: 2500 })).toBe(true);
  });

  test('un toque la salta en cualquier momento', () => {
    expect(animacionTerminada({ tocada: true, reducirMovimiento: false, transcurridoMs: 0 })).toBe(true);
    expect(animacionTerminada({ tocada: true, reducirMovimiento: false, transcurridoMs: 700 })).toBe(true);
  });

  test('con «reducir movimiento» no hay animación: termina enseguida', () => {
    expect(animacionTerminada({ tocada: false, reducirMovimiento: true, transcurridoMs: 0 })).toBe(true);
  });
});

describe('TRAMOS (P-splash-storyboard)', () => {
  test('los tiempos del guion', () => {
    expect(TRAMOS).toEqual({
      marca: { desde: 200, hasta: 600 },
      latido: { desde: 450, hasta: 750 },
      anillo: { desde: 450, hasta: 1050 },
      nombre: { desde: 600, hasta: 900 },
      autoria: { desde: 750, hasta: 1050 },
    });
  });

  test('nada se mueve al principio y todo termina antes que la animación', () => {
    for (const t of Object.values(TRAMOS)) {
      expect(t.desde).toBeGreaterThanOrEqual(200);
      expect(t.hasta).toBeGreaterThan(t.desde);
      expect(t.hasta).toBeLessThanOrEqual(DURACION_ANIMACION_MS);
    }
  });
});
