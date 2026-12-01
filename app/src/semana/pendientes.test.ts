/**
 * @jest-environment node
 */
import type { ItemSemana } from './nucleo';
import type { Pendiente } from './almacen';
import { combinarConPendientes, itemsHasta, transmisionNueva } from './pendientes';

function item(extra: Partial<ItemSemana> = {}): ItemSemana {
  return {
    clave: 'fija:f1:2026-11-19', fecha: '2026-11-19', hora: '18:00', tipo: 'dominical',
    datos: { celebrante: 'P. Web' }, origen: 'fija', fijaId: 'f1', serieId: null, serie: null,
    diaSemanaFija: 4, id: 't1', saltada: false, editada: true,
    actualizadoEn: '2026-11-19T15:00:00.000Z', actualizadoDesde: 'web', ...extra,
  };
}

function pendiente(extra: Partial<Pendiente> = {}): Pendiente {
  return {
    clave: 'fija:f1:2026-11-19', fecha: '2026-11-19', hora: '18:30', tipo: 'dominical', origen: 'fija',
    fijaId: 'f1', serieId: null, datos: { celebrante: 'P. App' },
    editadoEn: '2026-11-19T16:00:00.000Z', rechazado: false, ...extra,
  };
}

test('un pendiente más nuevo que el servidor gana y sale marcado', () => {
  const r = combinarConPendientes([item()], [pendiente()]);
  expect(r.perdidos).toEqual([]);
  expect(r.items[0]).toMatchObject({ datos: { celebrante: 'P. App' }, hora: '18:30', pendiente: true, rechazado: false });
});

test('si la web guardó después, gana el servidor y el pendiente se pierde', () => {
  const r = combinarConPendientes([item({ actualizadoEn: '2026-11-19T17:00:00.000Z' })], [pendiente()]);
  expect(r.perdidos).toEqual(['fija:f1:2026-11-19']);
  expect(r.items[0]).toMatchObject({ datos: { celebrante: 'P. Web' }, pendiente: false });
});

test('un pendiente rechazado deja los datos del servidor y la marca', () => {
  const r = combinarConPendientes([item()], [pendiente({ rechazado: true })]);
  expect(r.items[0]).toMatchObject({ datos: { celebrante: 'P. Web' }, pendiente: false, rechazado: true });
});

test('transmisionNueva: de una sola vez, con un id válido y pendiente de crear', () => {
  const { item: i, pendiente: p } = transmisionNueva({ fecha: '2026-11-19', hora: '10:00', tipo: 'dominical', datos: { celebrante: 'P. Ana' } }, new Date('2026-11-19T16:00:00.000Z'));
  expect(p.clave).toMatch(/^unica:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(p).toMatchObject({ origen: 'unica', fijaId: null, serieId: null, nueva: true, rechazado: false, editadoEn: '2026-11-19T16:00:00.000Z' });
  expect(i).toMatchObject({ clave: p.clave, fecha: '2026-11-19', hora: '10:00', pendiente: true });
});

test('itemsHasta: las agregadas se ven aunque no se haya bajado nada, y llega a seis días después', () => {
  const nueva = (fecha: string) => transmisionNueva({ fecha, hora: '10:00', tipo: 'dominical', datos: {} }, new Date()).pendiente;
  // Viernes 20: el miércoles 25 es de la otra semana; el viernes 27 ya queda afuera.
  const lista = itemsHasta('2026-11-20', { fijas: [], series: [], transmisiones: [] }, [nueva('2026-11-20'), nueva('2026-11-25'), nueva('2026-11-27')]);
  expect(lista.map((i) => [i.fecha, i.pendiente])).toEqual([['2026-11-20', true], ['2026-11-25', true]]);
});

test('itemsHasta: la que ya está en la copia no sale dos veces, y una rechazada se marca', () => {
  const { pendiente: p } = transmisionNueva({ fecha: '2026-11-20', hora: '10:00', tipo: 'dominical', datos: {} }, new Date());
  const fila = { id: p.clave.slice(6), clave: p.clave, fecha: p.fecha, hora: p.hora, tipo: p.tipo, datos: {}, origen: 'unica', fija_id: null, serie_id: null, saltada: false, editada: false, actualizado_en: null, actualizado_desde: 'web' };
  expect(itemsHasta('2026-11-20', { fijas: [], series: [], transmisiones: [fila] }, [p])).toHaveLength(1);
  expect(itemsHasta('2026-11-20', { fijas: [], series: [], transmisiones: [] }, [{ ...p, rechazado: true }])[0]).toMatchObject({ rechazado: true, pendiente: false });
});
