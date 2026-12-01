import { act } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

jest.mock('../../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

import type { ControlSesion } from '../../sesion/control';
import { olvidarEmblemas } from '../../sesion/emblemas';
import ElegirParroquia from './ElegirParroquia';

const PARROQUIAS = [
  { id: '1', slug: 'ciudad-arce', nombre: 'Inmaculada Concepción de María' },
  { id: '2', slug: 'san-jose', nombre: 'San José' },
];
const estado = { parroquias: PARROQUIAS, parroquia: null };
const control = {
  tienda: { suscribir: () => () => undefined, obtener: () => estado },
  elegir: jest.fn(),
  revisar: jest.fn(),
} as unknown as ControlSesion;

const fetchReal = global.fetch;
afterEach(() => {
  global.fetch = fetchReal;
  olvidarEmblemas();
});

async function mostrar() {
  const raiz = createRoot();
  await act(async () => {
    raiz.render(<ElegirParroquia control={control} origen="https://envivo.ejemplo.org" />);
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  return raiz;
}

const imagenes = (raiz: ReturnType<typeof createRoot>): TestInstance[] => raiz.container.queryAll((n) => n.type === 'Image');
const radios = (raiz: ReturnType<typeof createRoot>): TestInstance[] => raiz.container.queryAll((n) => n.props.accessibilityRole === 'radio');

function conConfig() {
  global.fetch = jest.fn(async (url: string) => {
    if (!url.includes('/ciudad-arce/')) return { status: 404, text: async () => '' };
    return {
      status: 200,
      text: async () => JSON.stringify({ slug: 'ciudad-arce', lugar: 'Ciudad Arce', logos: { blanco: { src: 'medios/b.png' } } }),
    };
  }) as unknown as typeof fetch;
}

describe('ElegirParroquia', () => {
  it('muestra el logo y el lugar de la que los tiene publicados; las demás, la iglesia', async () => {
    conConfig();
    const raiz = await mostrar();
    expect(imagenes(raiz).map((i) => (i.props.source as { uri: string }).uri)).toEqual(['https://envivo.ejemplo.org/ciudad-arce/medios/b.png']);
    expect(radios(raiz).map((r) => r.props.accessibilityLabel)).toEqual(['Inmaculada Concepción de María, Ciudad Arce', 'San José']);
  });

  it('si el logo no carga, vuelve la iglesia', async () => {
    conConfig();
    const raiz = await mostrar();
    await act(async () => {
      (imagenes(raiz)[0].props.onError as () => void)();
    });
    expect(imagenes(raiz)).toHaveLength(0);
  });

  it('sin internet la lista sale igual', async () => {
    global.fetch = jest.fn(async () => {
      throw new Error('sin red');
    }) as unknown as typeof fetch;
    const raiz = await mostrar();
    expect(radios(raiz)).toHaveLength(2);
    expect(imagenes(raiz)).toHaveLength(0);
  });
});
