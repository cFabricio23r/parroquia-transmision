import { textoBateriaReporte, textoDuracion, textoRotulos, textoSenal, textoTitulo } from './textos';
import type { Reporte } from './tipos';

describe('textos del resumen', () => {
  it('duración', () => {
    expect(textoDuracion(4360)).toBe('1:12:40');
    expect(textoDuracion(760)).toBe('0:12:40');
    expect(textoDuracion(5)).toBe('0:00:05');
    expect(textoDuracion(NaN)).toBe('—');
  });

  it('rótulos', () => {
    expect(textoRotulos({ salieron: 6, total: 6 })).toBe('6 de 6');
    expect(textoRotulos({ salieron: 3, total: null })).toBe('3');
    // Cambió de transmisión: pudieron salir más que los del primer tipo.
    expect(textoRotulos({ salieron: 8, total: 6 })).toBe('8');
  });

  it('señal', () => {
    expect(textoSenal({ cuantos: 0, segundos: 0 })).toBe('Sin cortes');
    expect(textoSenal({ cuantos: 1, segundos: 7 })).toBe('1 corte · 7 s');
    expect(textoSenal({ cuantos: 2, segundos: 31 })).toBe('2 cortes · 31 s');
    expect(textoSenal({ cuantos: 2, segundos: 125 })).toBe('2 cortes · 2 min 5 s');
    expect(textoSenal({ cuantos: 2, segundos: 120 })).toBe('2 cortes · 2 min');
  });

  it('batería', () => {
    expect(textoBateriaReporte({ inicio: 92, fin: 68, cargo: false })).toBe('92 → 68 %');
    expect(textoBateriaReporte({ inicio: null, fin: null, cargo: null })).toBe('—');
  });

  it('título: tipo, día y quién transmitió', () => {
    const r = { tipoNombre: 'Misa dominical', empezo: new Date(2026, 10, 29, 9, 0).toISOString(), transmitio: 'Ana' } as Reporte;
    expect(textoTitulo(r)).toBe('Misa dominical · domingo 29 de noviembre · transmitió Ana');
    expect(textoTitulo({ ...r, transmitio: null })).toBe('Misa dominical · domingo 29 de noviembre');
  });
});
