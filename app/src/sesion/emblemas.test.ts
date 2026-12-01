import { emblemaDe, leerEmblemas, logoPara, olvidarEmblemas, type Emblema } from './emblemas';

const ORIGEN = 'https://envivo.ejemplo.org';
const config = (slug: string, extra: object = {}) =>
  JSON.stringify({
    slug,
    lugar: ' Ciudad Arce ',
    logos: { blanco: { src: 'medios/logo-blanco.png', alt: 'x' }, color: { src: 'medios/logo-color.png', alt: 'x' } },
    ...extra,
  });

beforeEach(() => olvidarEmblemas());

describe('emblemaDe', () => {
  it('da el lugar y las direcciones de los dos logos', () => {
    expect(emblemaDe(config('ciudad-arce'), ORIGEN, 'ciudad-arce')).toEqual({
      lugar: 'Ciudad Arce',
      blanco: ORIGEN + '/ciudad-arce/medios/logo-blanco.png',
      color: ORIGEN + '/ciudad-arce/medios/logo-color.png',
    });
  });

  it('el config de otra parroquia o algo que no es un config no da emblema', () => {
    expect(emblemaDe(config('otra'), ORIGEN, 'ciudad-arce')).toBeNull();
    expect(emblemaDe('<html>', ORIGEN, 'ciudad-arce')).toBeNull();
    expect(emblemaDe('[]', ORIGEN, 'ciudad-arce')).toBeNull();
  });

  it('un logo fuera de medios/ no se usa', () => {
    const raros = [{ src: 'https://otro.org/x.png' }, { src: 'medios/../x.png' }, 'medios/x.png', null];
    for (const blanco of raros) {
      expect(emblemaDe(config('a-b', { logos: { blanco }, lugar: '' }), ORIGEN, 'a-b')).toEqual({ lugar: null, blanco: null, color: null });
    }
  });
});

describe('leerEmblemas', () => {
  const responder = (porSlug: Record<string, { status: number; texto: string } | 'red'>) =>
    jest.fn(async (url: string) => {
      const slug = new URL(url).pathname.split('/')[1];
      const r = porSlug[slug];
      if (!r || r === 'red') throw new Error('sin red');
      return { status: r.status, text: async () => r.texto };
    });

  it('avisa de las que pudo leer y sigue si una falla', async () => {
    const f = responder({ 'uno-a': { status: 200, texto: config('uno-a') }, 'dos-b': 'red', 'tres-c': { status: 404, texto: '' }, 'cua-d': { status: 200, texto: config('cua-d') } });
    const vistos: string[] = [];
    await leerEmblemas(['uno-a', 'dos-b', 'tres-c', 'cua-d'], { origen: ORIGEN, fetch: f as unknown as typeof fetch }, (s) => vistos.push(s));
    expect(vistos.sort()).toEqual(['cua-d', 'uno-a']);
  });

  it('lo ya leído no se vuelve a pedir; lo que falló sí', async () => {
    const f = responder({ 'uno-a': { status: 200, texto: config('uno-a') }, 'dos-b': 'red' });
    const d = { origen: ORIGEN, fetch: f as unknown as typeof fetch };
    await leerEmblemas(['uno-a', 'dos-b'], d, () => undefined);
    const vistos: string[] = [];
    await leerEmblemas(['uno-a', 'dos-b'], d, (s) => vistos.push(s));
    expect(vistos).toEqual(['uno-a']);
    expect(f).toHaveBeenCalledTimes(3);
  });

  it('un slug inválido no rompe la lista', async () => {
    const f = responder({ 'uno-a': { status: 200, texto: config('uno-a') } });
    const vistos: string[] = [];
    await leerEmblemas(['../x', 'uno-a'], { origen: ORIGEN, fetch: f as unknown as typeof fetch }, (s) => vistos.push(s));
    expect(vistos).toEqual(['uno-a']);
  });
});

describe('logoPara', () => {
  const e: Emblema = { lugar: null, blanco: 'b', color: 'c' };
  it('blanco en oscuro y color en claro; si falta el suyo, el otro sobre un fondo', () => {
    expect(logoPara(e, 'oscuro')).toEqual({ uri: 'b', fondo: null });
    expect(logoPara(e, 'claro')).toEqual({ uri: 'c', fondo: null });
    expect(logoPara({ ...e, color: null }, 'claro')).toEqual({ uri: 'b', fondo: 'oscuro' });
    expect(logoPara({ ...e, blanco: null }, 'oscuro')).toEqual({ uri: 'c', fondo: 'claro' });
    expect(logoPara({ lugar: null, blanco: null, color: null }, 'oscuro')).toBeNull();
    expect(logoPara(null, 'oscuro')).toBeNull();
  });
});
