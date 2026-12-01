/**
 * @jest-environment node
 */
import { SEMANA } from './nucleo';
import type { ItemApp } from './pendientes';
import { diaLargo, proximaDeHoy, resumenSemana, sinPunto, subtituloElegir, TEXTOS_SEMANA, textoActualizado } from './textos';

test('los textos de la spec, exactos', () => {
  const todos = Object.values(TEXTOS_SEMANA);
  for (const t of [
    'Usar esta', 'Editar', 'Ver toda la semana', 'Transmisión sin preparar',
    'Lo que edites aquí vuelve a la web cuando hay internet. Sin internet, usa lo último que bajó.',
    'Transmisiones de hoy', 'Hoy no hay transmisiones preparadas.', 'Esta semana', 'Volver a hoy',
    'Pendiente de subir', 'No se pudo subir este cambio. Revísalo en la web.',
    'Este tipo ya no está en la parroquia. Cámbialo en la web.', 'Todavía no se bajó ninguna semana.',
  ]) {
    expect(todos).toContain(t);
  }
});

function item(hora: string, extra: Partial<ItemApp> = {}): ItemApp {
  return {
    clave: 'fija:' + hora, fecha: '2026-11-19', hora, tipo: 'dominical', datos: {}, origen: 'fija',
    fijaId: 'f', serieId: null, serie: null, diaSemanaFija: 4, id: null, saltada: false, editada: false,
    actualizadoEn: null, actualizadoDesde: null, pendiente: false, rechazado: false, ...extra,
  };
}

test('proximaDeHoy', () => {
  const items = [item('07:00'), item('10:00'), item('18:00')];
  expect(proximaDeHoy(items, new Date(2026, 10, 19, 10, 30))).toBe('fija:10:00');
  expect(proximaDeHoy(items, new Date(2026, 10, 19, 11, 5))).toBe('fija:18:00');
  expect(proximaDeHoy(items, new Date(2026, 10, 19, 19, 30))).toBeNull();
  const conSaltada = [item('10:00', { saltada: true }), item('18:00')];
  expect(proximaDeHoy(conSaltada, new Date(2026, 10, 19, 10, 30))).toBe('fija:18:00');
  expect(proximaDeHoy([item('10:00', { fecha: '2026-11-20' })], new Date(2026, 10, 19, 9, 0))).toBeNull();
});

test('resumenSemana: la próxima de hoy, o la que sigue en la semana', () => {
  const tipos = [{ clave: 'dominical', nombre: 'Santa Misa', datos: [], rotulos: [] }];
  const ahora = new Date(2026, 10, 19, 9, 0);
  const r = (items: ItemApp[], bajadaEn: string | null = 'x') => resumenSemana(items, tipos, bajadaEn, ahora);
  const manana = { fecha: '2026-11-20', clave: 'm' };
  expect(r([item('18:30'), item('10:00', { clave: 'b' })])).toBe('Hoy, 10:00 a. m. · Santa Misa');
  const dia = SEMANA.textoDia('2026-11-20');
  expect(r([item('07:00'), item('18:00', manana), item('06:00', { ...manana, clave: 'n' })])).toBe(dia + ', 6:00 a. m. · Santa Misa');
  expect(r([item('10:00', { saltada: true }), item('18:00', manana)])).toBe(dia + ', 6:00 p. m. · Santa Misa');
  expect(r([item('10:00', { tipo: 'ya-no' })])).toBe('Hoy, 10:00 a. m. · ya-no');
  expect(r([item('07:00')])).toBe('Ver las transmisiones preparadas');
  expect(r([])).toBe('No hay transmisiones preparadas');
  expect(r([], null)).toBe('Todavía no se bajó ninguna semana.');
});

test('textoActualizado', () => {
  const iso = new Date(2026, 10, 14, 18, 42).toISOString();
  expect(textoActualizado(iso, new Date(2026, 10, 19, 10, 0))).toBe('actualizado el 14 nov, 6:42 p. m.');
  expect(textoActualizado(iso, new Date(2026, 10, 14, 20, 0))).toBe('actualizado a las 6:42 p. m.');
  expect(textoActualizado('x', new Date())).toBe('');
});

test('subtituloElegir y diaLargo', () => {
  expect(diaLargo('2026-11-29')).toBe('Domingo 29 de noviembre');
  const iso = new Date(2026, 10, 29, 7, 12).toISOString();
  const ahora = new Date(2026, 10, 29, 8, 0);
  expect(subtituloElegir('2026-11-29', iso, true, ahora)).toBe('Domingo 29 de noviembre · actualizado a las 7:12 a. m.');
  expect(subtituloElegir('2026-11-29', iso, false, ahora)).toContain(' · sin internet');
  expect(subtituloElegir('2026-11-29', null, true, ahora)).toBe('Domingo 29 de noviembre');
});

test('sinPunto', () => {
  expect(sinPunto('● Faltan 2 datos')).toBe('Faltan 2 datos');
  expect(sinPunto('Listo')).toBe('Listo');
});
