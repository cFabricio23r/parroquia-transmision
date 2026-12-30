import { act } from 'react';
import { Linking } from 'react-native';
import { createRoot, type TestInstance } from 'test-renderer';

jest.mock('../config/compilacion', () => ({ obtenerConfig: jest.fn() }));

import { obtenerConfig } from '../config/compilacion';
import EnlacePrivacidad, { TEXTO_PRIVACIDAD } from './EnlacePrivacidad';

const config = obtenerConfig as jest.Mock;
const listo = {
  ok: true,
  config: { origenPlataforma: 'https://plataforma.example.org', supabaseUrl: 'https://ref.supabase.co', supabaseClavePublica: 'x' },
};

async function mostrar(desactivado = false) {
  const raiz = createRoot();
  await act(async () => {
    raiz.render(<EnlacePrivacidad desactivado={desactivado} />);
  });
  const boton = () => raiz.container.queryAll((i: TestInstance) => i.props.accessibilityLabel === TEXTO_PRIVACIDAD)[0];
  return { raiz, boton };
}

const textos = (n: unknown): string =>
  typeof n === 'string' ? n : n && typeof n === 'object' && 'children' in n ? (n as TestInstance).children.map(textos).join(' ') : '';

afterEach(() => jest.restoreAllMocks());

describe('EnlacePrivacidad', () => {
  it('abre la página de privacidad de la plataforma', async () => {
    config.mockReturnValue(listo);
    const abrir = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const { boton } = await mostrar();
    await act(async () => {
      boton().props.onClick({});
    });
    expect(abrir).toHaveBeenCalledWith('https://plataforma.example.org/privacidad');
  });

  it('si no se puede abrir, dice dónde está', async () => {
    config.mockReturnValue(listo);
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('sin navegador'));
    const { raiz, boton } = await mostrar();
    await act(async () => {
      boton().props.onClick({});
    });
    expect(textos(raiz.container)).toContain('plataforma.example.org/privacidad');
  });

  it('sin configuración no muestra nada', async () => {
    config.mockReturnValue({ ok: false, falta: 'X' });
    const { boton } = await mostrar();
    expect(boton()).toBeUndefined();
  });
});
