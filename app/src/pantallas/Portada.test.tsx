import { act } from 'react';
import { AccessibilityInfo } from 'react-native';
import { createRoot, type TestInstance } from 'test-renderer';

import { DURACION_ANIMACION_MS, SALIDA_MS } from '../portada/portada';
import Portada from './Portada';

const ZONAS = { top: 0, bottom: 0, left: 0, right: 0 };

async function mostrar(reducir: boolean) {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reducir);
  const onTerminada = jest.fn();
  const raiz = createRoot();
  const pintar = (visible: boolean) =>
    act(async () => {
      raiz.render(<Portada visible={visible} zonas={ZONAS} onTerminada={onTerminada} />);
    });
  await pintar(true);
  const boton = () => raiz.container.queryAll((i: TestInstance) => i.props.accessibilityLabel === 'Parroquia en Vivo. Cargando.')[0];
  return { onTerminada, boton, pintar };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const pasar = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

test('avisa una sola vez, al terminar la animación', async () => {
  const { onTerminada, boton } = await mostrar(false);
  await pasar(DURACION_ANIMACION_MS - 1);
  expect(onTerminada).not.toHaveBeenCalled();
  await pasar(1);
  expect(onTerminada).toHaveBeenCalledTimes(1);
  await act(async () => {
    boton().props.onClick({});
  });
  expect(onTerminada).toHaveBeenCalledTimes(1);
});

test('un toque la salta', async () => {
  const { onTerminada, boton } = await mostrar(false);
  expect(boton().props.accessibilityHint).toBe('Toca para saltar la presentación.');
  await act(async () => {
    boton().props.onClick({});
  });
  expect(onTerminada).toHaveBeenCalledTimes(1);
});

test('con «reducir movimiento» no espera la animación', async () => {
  const { onTerminada } = await mostrar(true);
  expect(onTerminada).toHaveBeenCalledTimes(1);
});

test('al irse se funde y deja de dibujarse', async () => {
  const { boton, pintar } = await mostrar(true);
  await pintar(false);
  await pasar(SALIDA_MS + 100);
  expect(boton()).toBeUndefined();
});
