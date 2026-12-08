// Pruebas del interruptor de YouTube. Las claves son falsas, solo para pruebas.
import { ajustesYoutube, SERVIDOR_YOUTUBE } from './youtube';
import { ClaveDeParroquia } from './origen';

const Y: ClaveDeParroquia = { clave: 'YT-CLAVE-FALSA-3333', guardadaEn: '2026-12-01T10:00:00Z' };

describe('ajustesYoutube', () => {
  it('el servidor es fijo', () => {
    expect(SERVIDOR_YOUTUBE).toBe('rtmps://a.rtmps.youtube.com/live2');
  });
  it('sin clave no hay, aunque el celular lo tenga encendido', () => {
    expect(ajustesYoutube({ youtube: null, celular: { youtube: true } })).toEqual({ hay: false, encendido: false, url: '' });
  });
  it('con clave y sin valor en el celular: encendido con la url armada', () => {
    expect(ajustesYoutube({ youtube: Y, celular: {} })).toEqual({
      hay: true,
      encendido: true,
      url: SERVIDOR_YOUTUBE + '/YT-CLAVE-FALSA-3333',
    });
  });
  it('con clave y youtube false: apagado y sin url', () => {
    expect(ajustesYoutube({ youtube: Y, celular: { youtube: false } })).toEqual({ hay: true, encendido: false, url: '' });
  });
  it('la url nunca lleva espacios: los de los bordes se recortan', () => {
    const r = ajustesYoutube({ youtube: { clave: '  YT-CLAVE-FALSA-4444 \n', guardadaEn: 'x' }, celular: {} });
    expect(r).toEqual({ hay: true, encendido: true, url: SERVIDOR_YOUTUBE + '/YT-CLAVE-FALSA-4444' });
  });
  it('una clave con espacios por dentro se trata como si no hubiera', () => {
    expect(ajustesYoutube({ youtube: { clave: 'YT-1 2', guardadaEn: 'x' }, celular: {} })).toEqual({ hay: false, encendido: false, url: '' });
  });
  it('la clave va de 1 a 200 caracteres; más larga se trata como si no hubiera', () => {
    const c200 = 'y'.repeat(200);
    expect(ajustesYoutube({ youtube: { clave: c200, guardadaEn: 'x' }, celular: {} }).url).toBe(SERVIDOR_YOUTUBE + '/' + c200);
    expect(ajustesYoutube({ youtube: { clave: 'y'.repeat(201), guardadaEn: 'x' }, celular: {} })).toEqual({ hay: false, encendido: false, url: '' });
    expect(ajustesYoutube({ youtube: { clave: '   ', guardadaEn: 'x' }, celular: {} })).toEqual({ hay: false, encendido: false, url: '' });
  });
});
