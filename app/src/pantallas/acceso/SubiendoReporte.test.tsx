import { act } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

import SubiendoReporte, { mostrarSubiendo } from './SubiendoReporte';

jest.mock('../../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));

it('tapa la pantalla mientras sube, se puede cancelar y se oculta', async () => {
  const raiz = createRoot();
  await act(async () => {
    raiz.render(<SubiendoReporte />);
  });
  const boton = () => raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'button' && i.props.accessibilityLabel === 'Cancelar')[0];
  expect(boton()).toBeUndefined();
  const cancelar = jest.fn();
  let ocultar = () => {};
  await act(async () => {
    ocultar = mostrarSubiendo(cancelar);
  });
  await act(async () => {
    boton().props.onClick({});
  });
  expect(cancelar).toHaveBeenCalledTimes(1);
  await act(async () => ocultar());
  expect(boton()).toBeUndefined();
});
