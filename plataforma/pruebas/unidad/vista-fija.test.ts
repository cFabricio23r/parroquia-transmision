import { describe, expect, it } from 'vitest';
import { cabeFija, fijaSegunAncho, MARGEN_VISTA_FIJA } from '../../lib/editor/vista-fija';

describe('Vista previa fija (mejora 7)', () => {
  it('se fija solo si cabe entera, con el aire de arriba y de abajo', () => {
    expect(MARGEN_VISTA_FIJA).toBe(24);
    expect(cabeFija(650, 900)).toBe(true);
    expect(cabeFija(650, 690)).toBe(false);
    expect(cabeFija(650, 698)).toBe(true); // el límite exacto: 650 + 48
    expect(cabeFija(720, 768 - 64)).toBe(false); // la laptop baja
  });
  it('en una sola columna no se fija', () => {
    expect(fijaSegunAncho(1920)).toBe(true);
    expect(fijaSegunAncho(1100)).toBe(false);
    expect(fijaSegunAncho(800)).toBe(false);
  });
});
