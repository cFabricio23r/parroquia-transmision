import { act } from 'react';
import { Dimensions } from 'react-native';
import { createRoot, type TestInstance } from 'test-renderer';

jest.mock('../../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

import { fechaLocal } from '../../semana/sincronizar';
import { TEXTOS_SEMANA as T } from '../../semana/textos';
import ElegirTransmision, { type PropsElegir } from './ElegirTransmision';

type Item = PropsElegir['items'][number];
// 2026-11-29 es domingo.
const HOY = '2026-11-29';
const item = (x: Partial<Item>): Item =>
  ({ clave: 'a', fecha: HOY, hora: '23:59', tipo: 'misa', datos: {}, saltada: false, ...x }) as Item;
const TIPOS = [{ clave: 'misa', nombre: 'Misa dominical', campos: [] }] as unknown as PropsElegir['tipos'];

async function mostrar(o: Partial<PropsElegir> = {}) {
  const p: PropsElegir = {
    items: [item({})],
    hoy: HOY,
    tipos: TIPOS,
    hayRed: true,
    bajadaEn: new Date(2026, 10, 29, 7, 12).toISOString(),
    onUsar: jest.fn(),
    onEditar: jest.fn(),
    onSinPreparar: jest.fn(),
    onCerrar: jest.fn(),
    ...o,
  };
  const raiz = createRoot();
  await act(async () => {
    raiz.render(<ElegirTransmision {...p} />);
  });
  const textos = () => {
    const t: string[] = [];
    const ir = (n: unknown) => {
      if (typeof n === 'string') t.push(n);
      else if (n && typeof n === 'object' && 'children' in n) (n as TestInstance).children.forEach(ir);
    };
    ir(raiz.container);
    return t.join(' | ');
  };
  const boton = (empieza: string) =>
    raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'button' && String(i.props.accessibilityLabel).startsWith(empieza))[0];
  const tocar = (l: string) =>
    act(async () => {
      boton(l).props.onClick({});
    });
  const angostas = () => raiz.container.queryAll((i: TestInstance) => i.props.testID === 'fila-angosta').length;
  return { p, textos, boton, tocar, angostas };
}

test('hoy: la próxima con Usar y Editar, y sin preparar', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 29, 8, 0), doNotFake: ['queueMicrotask', 'setImmediate', 'setTimeout', 'nextTick'] });
  const { p, textos, boton, tocar } = await mostrar();
  expect(textos()).toContain('11:59');
  expect(textos()).toContain('p. m.');
  expect(textos()).toContain(T.proxima);
  expect(textos()).toContain('Domingo 29 de noviembre · actualizado a las 7:12 a. m.');
  expect(boton('Usar esta').props.accessibilityLabel).toContain('11:59 p. m., Misa dominical');
  await tocar(T.usar);
  expect(p.onUsar).toHaveBeenCalledWith(p.items[0]);
  await tocar(T.editar);
  expect(p.onEditar).toHaveBeenCalledWith(p.items[0]);
  await tocar(T.sinPreparar);
  expect(p.onSinPreparar).toHaveBeenCalledTimes(1);
  await tocar('Cerrar');
  expect(p.onCerrar).toHaveBeenCalledTimes(1);
  jest.useRealTimers();
});

test('la semana muestra los días, sin las saltadas, y se vuelve a hoy', async () => {
  const { textos, tocar, boton } = await mostrar({
    items: [item({}), item({ clave: 'b', fecha: '2026-11-25', hora: '18:00' }), item({ clave: 'c', fecha: '2026-11-26', hora: '05:05', saltada: true })],
  });
  expect(textos()).not.toContain('6:00');
  await tocar(T.verSemana);
  expect(textos()).toContain('6:00');
  expect(textos()).not.toContain('5:05');
  expect(textos()).toContain(T.sinTransmisiones);
  await tocar(T.volver);
  expect(boton(T.verSemana)).toBeDefined();
});

test('un tipo que ya no existe no se puede usar', async () => {
  const { textos, boton } = await mostrar({ items: [item({ tipo: 'otro' })] });
  expect(textos()).toContain(T.tipoNoDisponible);
  expect(boton(T.usar).props.accessibilityState).toEqual({ disabled: true });
});

test('avisa lo pendiente, lo rechazado, sin internet, vacío y sin copia', async () => {
  const a = await mostrar({ items: [item({ pendiente: true, rechazado: true } as Partial<Item>)], hayRed: false });
  expect(a.textos()).toContain(T.pendiente);
  expect(a.textos()).toContain(T.rechazado);
  expect(a.textos()).toContain('sin internet');
  expect((await mostrar({ items: [] })).textos()).toContain(T.vacioHoy);
  const sin = await mostrar({ items: [], bajadaEn: null });
  expect(sin.textos()).toContain(T.sinCache);
  expect(sin.boton(T.verSemana)).toBeUndefined();
  expect(sin.boton(T.sinPreparar)).toBeDefined();
});

test('sin haber bajado nada, lo agregado en la app se ve; y la semana llega a seis días después de hoy', async () => {
  // Domingo 29: la del jueves 3 es de la otra semana.
  const { textos, tocar } = await mostrar({ bajadaEn: null, items: [item({}), item({ clave: 'd', fecha: '2026-12-03', hora: '18:00' })] });
  expect(textos()).not.toContain(T.sinCache);
  await tocar(T.verSemana);
  expect(textos()).toContain('6:00');
});

it.each([[390, 844, 1], [844, 390, 0]])('a %d×%d, los dos botones de la destacada van debajo solo si está parado', async (width, height, filas) => {
  const antes = Dimensions.get('window');
  act(() => Dimensions.set({ window: { ...antes, width, height } }));
  const hoy = fechaLocal(new Date());
  const { angostas } = await mostrar({ hoy, items: [item({ fecha: hoy })] });
  expect(angostas()).toBe(filas);
  act(() => Dimensions.set({ window: antes }));
});
