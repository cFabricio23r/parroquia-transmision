import { TIPOS_COMUNES } from '../semana/nucleo';
import { leerEnPanel, lineaTransmision, mismaEnPanel, sigueElegida, textoFaltan } from './elegida';

const tipo = TIPOS_COMUNES[0];

describe('leerEnPanel', () => {
  it('da el tipo del panel y cuántos datos faltan', () => {
    const p = leerEnPanel(JSON.stringify({ tipo: tipo.clave }), TIPOS_COMUNES);
    expect(p).toMatchObject({ tipo: tipo.clave, nombre: tipo.nombre });
    expect(typeof p?.faltan).toBe('number');
  });
  it('con algo que no se entiende, null', () => {
    for (const malo of ['', '{', 'null', '[]', '{}', '{"tipo":3}', '{"tipo":"no-existe"}']) expect(leerEnPanel(malo, TIPOS_COMUNES)).toBeNull();
  });
});

describe('lineaTransmision', () => {
  const p = { tipo: 'a', nombre: 'Misa dominical', faltan: 0 };
  const el = { tipo: 'a', hora: '09:00', fecha: '2026-11-29' };
  it('con la elegida de la semana suma la hora', () => {
    expect(lineaTransmision(p, el)).toBe('Misa dominical · 9:00 a. m.');
    expect(lineaTransmision(p, el, '2026-11-29')).toBe('Misa dominical · hoy, 9:00 a. m.');
    expect(lineaTransmision(p, el, '2026-11-30')).toBe('Misa dominical · 9:00 a. m.');
  });
  it('sin elegida, o si el panel ya tiene otro tipo, no pone la hora de la elegida', () => {
    expect(lineaTransmision(p, null)).toBe('Misa dominical');
    expect(lineaTransmision({ ...p, tipo: 'b' }, el)).toBe('Misa dominical');
    expect(sigueElegida({ ...p, tipo: 'b' }, el)).toBe(false);
    expect(lineaTransmision(null, el)).toBeNull();
  });
});

test('textoFaltan y mismaEnPanel', () => {
  expect([0, 1, 3, null].map(textoFaltan)).toEqual(['datos completos', 'falta 1 dato', 'faltan 3 datos', null]);
  expect(mismaEnPanel({ tipo: 'a', nombre: 'A', faltan: 1 }, { tipo: 'a', nombre: 'A', faltan: 1 })).toBe(true);
  expect(mismaEnPanel({ tipo: 'a', nombre: 'A', faltan: 1 }, { tipo: 'a', nombre: 'A', faltan: 0 })).toBe(false);
  expect(mismaEnPanel(null, null)).toBe(true);
});
