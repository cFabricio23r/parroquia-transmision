import { LLAVE_APARIENCIA, aparienciaValida, guardarApariencia, leerApariencia, temaDe } from './apariencia';

const tienda = (v: string | null | Error) => ({
  getItemAsync: async () => {
    if (v instanceof Error) throw v;
    return v;
  },
  setItemAsync: jest.fn(async (_k: string, _v: string) => undefined),
});

test('un valor desconocido o ilegible es «sistema»', async () => {
  expect(aparienciaValida('azul')).toBe('sistema');
  expect(await leerApariencia(tienda(null))).toBe('sistema');
  expect(await leerApariencia(tienda(new Error('x')))).toBe('sistema');
  expect(await leerApariencia(tienda('claro'))).toBe('claro');
});

test('sistema sigue al celular; sin dato, oscuro; lo elegido manda', () => {
  expect(temaDe('sistema', 'light')).toBe('claro');
  expect(temaDe('sistema', 'dark')).toBe('oscuro');
  expect(temaDe('sistema', null)).toBe('oscuro');
  expect(temaDe('oscuro', 'light')).toBe('oscuro');
  expect(temaDe('claro', 'dark')).toBe('claro');
});

test('se guarda en la llave del celular', async () => {
  const s = tienda(null);
  await guardarApariencia('claro', s);
  expect(s.setItemAsync).toHaveBeenCalledWith(LLAVE_APARIENCIA, 'claro');
});
