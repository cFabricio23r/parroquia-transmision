// La transición que arma el editor (pantallas más opciones, Tarea 10): el nombre del archivo y si el
// navegador puede armarla. El video en sí se prueba en pruebas/navegador/transicion.mjs (Chrome real).
import { afterEach, describe, expect, it } from 'vitest';
import {
  DURACIONES_TRANSICION,
  elegirTransicion,
  nombreArchivoTransicion,
  puedeArmarTransicion,
  puntoTransicionMs,
  transicionDeBorrador,
  versionElegida,
  versionesTransicion,
} from '../../lib/editor/transicion';

const CON_IMAGEN = { patrono: { imagen: { src: 'medios/p.png', alt: 'San José' } } };

describe('transicionDeBorrador (mejora 6)', () => {
  it('sin elección: logo y 2 s', () => {
    expect(transicionDeBorrador({})).toEqual({ version: 'logo', duracion: 2 });
  });
  it('con la elección y la imagen del patrono, la elección', () => {
    expect(transicionDeBorrador({ ...CON_IMAGEN, transicion: { version: 'patrono', duracion: 3 } })).toEqual({ version: 'patrono', duracion: 3 });
  });
  it('patrono sin imagen: logo, con la duración elegida', () => {
    expect(transicionDeBorrador({ transicion: { version: 'patrono', duracion: 3 } })).toEqual({ version: 'logo', duracion: 3 });
  });
  it('valores raros: 2 s y logo', () => {
    for (const d of [2.5, '2', 0, 6, null]) expect(transicionDeBorrador({ transicion: { version: 'logo', duracion: d } }).duracion).toBe(2);
    expect(transicionDeBorrador({ ...CON_IMAGEN, transicion: { version: 'otra', duracion: 1 } })).toEqual({ version: 'logo', duracion: 1 });
    expect(transicionDeBorrador({ transicion: 'logo' })).toEqual({ version: 'logo', duracion: 2 });
  });
  it('las duraciones van de 1 a 5', () => {
    expect(DURACIONES_TRANSICION).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('puntoTransicionMs (mejora 6)', () => {
  it('la mitad de la duración', () => {
    expect(DURACIONES_TRANSICION.map(puntoTransicionMs)).toEqual([500, 1000, 1500, 2000, 2500]);
  });
});

describe('elegirTransicion (mejora 6)', () => {
  it('cambiar la duración conserva la versión', () => {
    expect(elegirTransicion({}, { duracion: 3 })).toEqual({ version: 'logo', duracion: 3 });
    expect(elegirTransicion({ ...CON_IMAGEN, transicion: { version: 'patrono', duracion: 2 } }, { duracion: 1 })).toEqual({ version: 'patrono', duracion: 1 });
  });
  it('cambiar la versión conserva la duración', () => {
    expect(elegirTransicion({ ...CON_IMAGEN, transicion: { version: 'logo', duracion: 3 } }, { version: 'patrono' })).toEqual({ version: 'patrono', duracion: 3 });
  });
});

describe('nombreArchivoTransicion', () => {
  it('Transicion_<slug>_Logo.webm y _Patrono.webm', () => {
    expect(nombreArchivoTransicion('ciudad-arce', 'logo')).toBe('Transicion_ciudad-arce_Logo.webm');
    expect(nombreArchivoTransicion('san-jose-ejemplo', 'patrono')).toBe('Transicion_san-jose-ejemplo_Patrono.webm');
  });
});

describe('puedeArmarTransicion', () => {
  const g = globalThis as Record<string, unknown>;
  const antes = g.VideoEncoder;
  afterEach(() => {
    if (antes === undefined) delete g.VideoEncoder;
    else g.VideoEncoder = antes;
  });
  it('sin VideoEncoder (Firefox, Safari viejo, página insegura) da false', async () => {
    delete g.VideoEncoder;
    expect(await puedeArmarTransicion()).toBe(false);
  });
  it('con un VideoEncoder que no sabe VP9 con transparencia, también false', async () => {
    g.VideoEncoder = class {
      static isConfigSupported() {
        return Promise.resolve({ supported: false });
      }
    };
    expect(await puedeArmarTransicion()).toBe(false);
  });
});

describe('versionesTransicion', () => {
  it('sin imagen del patrono, solo el logo', () => {
    expect(versionesTransicion({})).toEqual(['logo']);
    expect(versionesTransicion({ patrono: { nombre: 'San José' } })).toEqual(['logo']);
    expect(versionesTransicion({ patrono: { imagen: { src: '' } } })).toEqual(['logo']);
  });
  it('con imagen del patrono, las dos', () => {
    expect(versionesTransicion({ patrono: { imagen: { src: 'medios/patrono-1234abcd.png', alt: 'San José' } } })).toEqual(['logo', 'patrono']);
  });
  it('la versión elegida vuelve al logo si la del patrono no está', () => {
    expect(versionElegida({}, 'patrono')).toBe('logo');
    expect(versionElegida({ patrono: { imagen: { src: 'medios/p.png' } } }, 'patrono')).toBe('patrono');
    expect(versionElegida({ patrono: { imagen: { src: 'medios/p.png' } } }, 'logo')).toBe('logo');
  });
});

describe('los cuadros de la sección (W-transicion)', async () => {
  const { cuadrosDeTransicion } = await import('../../app/editor/p/[slug]/transicion/CuadrosTransicion');
  it('salen de la duración: el del medio es el punto de transición', () => {
    expect(cuadrosDeTransicion(2).map((c) => c.rotulo)).toEqual(['0,3 s', '1 s', '1,7 s']);
    expect(cuadrosDeTransicion(3)[1].segundo).toBe(1.5);
    expect(cuadrosDeTransicion(1).map((c) => c.segundo)).toEqual([0.15, 0.5, 0.85]);
  });
});
