import { HOLA_MS, leerEstadoPanel, mensajeHola, mensajeOrden, PANEL_AUSENTE_MS, ROTULOS_INICIAL } from './rotulosPanel';

const SLUG = 'ciudad-arce';
const base = { pev: 1, parroquia: SLUG, de: 'panel', tipo: 'estado' };
const R = (id: string, nombre = id.toUpperCase()) => ({ id, nombre, texto: 'texto de ' + id, falta: false });

describe('leerEstadoPanel', () => {
  it('lo que no es el estado de este panel es null', () => {
    for (const d of [null, undefined, 'x', 7, [], {}, { ...base, pev: 2 }, { ...base, parroquia: 'san-jose' }, { ...base, de: 'celular' }, { ...base, tipo: 'hola' }, { ...base, rotulos: 'no' }]) {
      expect(leerEstadoPanel(d, SLUG)).toBeNull();
    }
  });
  it('lee la lista y los estados', () => {
    expect(leerEstadoPanel({ ...base, rotulos: [R('a'), R('b'), R('c')], alAire: 'a', sigue: 'b', salieron: ['a'] }, SLUG)).toEqual({
      panel: 'conectado',
      rotulos: [R('a'), R('b'), R('c')],
      alAire: 'a',
      sigue: 'b',
      salieron: ['a'],
    });
  });
  it('descarta rótulos sin id o sin nombre, y los repetidos', () => {
    const e = leerEstadoPanel({ ...base, rotulos: [R('a'), { id: '', nombre: 'x' }, { id: 'z' }, { nombre: 'y' }, null, 'b', R('a', 'otra vez'), { id: 'c', nombre: 'C' }] }, SLUG);
    expect(e?.rotulos).toEqual([R('a'), { id: 'c', nombre: 'C', texto: '', falta: false }]);
  });
  it('alAire y sigue que no están en la lista quedan en null', () => {
    const e = leerEstadoPanel({ ...base, rotulos: [R('a')], alAire: 'x', sigue: 7, salieron: ['a', 'x', 3, null] }, SLUG);
    expect(e).toMatchObject({ alAire: null, sigue: null, salieron: ['a'] });
  });
  it('una lista vacía es un panel conectado sin rótulos', () => {
    expect(leerEstadoPanel({ ...base, rotulos: [] }, SLUG)).toEqual({ panel: 'conectado', rotulos: [], alAire: null, sigue: null, salieron: [] });
  });
});

describe('mensajes al panel', () => {
  it('el saludo', () => {
    expect(mensajeHola(SLUG)).toEqual({ pev: 1, parroquia: SLUG, de: 'celular', tipo: 'hola' });
  });
  it('las tres órdenes', () => {
    expect(mensajeOrden(SLUG, { orden: 'mostrar', id: 'salmo' })).toEqual({ pev: 1, parroquia: SLUG, de: 'celular', tipo: 'orden', orden: 'mostrar', id: 'salmo' });
    expect(mensajeOrden(SLUG, { orden: 'siguiente' })).toEqual({ pev: 1, parroquia: SLUG, de: 'celular', tipo: 'orden', orden: 'siguiente' });
    expect(mensajeOrden(SLUG, { orden: 'ocultar' })).toEqual({ pev: 1, parroquia: SLUG, de: 'celular', tipo: 'orden', orden: 'ocultar' });
  });
  it('los tiempos del contrato', () => {
    expect(HOLA_MS).toBe(10000);
    expect(PANEL_AUSENTE_MS).toBe(25000);
    expect(ROTULOS_INICIAL).toEqual({ panel: 'falta', rotulos: [], alAire: null, sigue: null, salieron: [] });
  });
});
