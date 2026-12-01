// El enlace propio de descarga (/app) y su QR.
import { describe, expect, it } from 'vitest';
import config from '../../next.config';
import { DRIVE_APP, QR_LADO, QR_TRAZO, RUTA_APP, URL_APP } from '../../lib/descarga-app';
import { revisarSlug } from '../../lib/slug';

describe('descarga de la app', () => {
  it('/app redirige a Drive sin quedar fija en los navegadores', async () => {
    expect(URL_APP).toBe('https://envivo.parroquiaciudadarce.org/app');
    expect(DRIVE_APP).toBe('https://drive.google.com/file/d/1nnNnZ7gUDpB2BzzLY9o6IUg21sAL7m02/view?usp=sharing');
    expect(await config.redirects!()).toEqual([{ source: RUTA_APP, destination: DRIVE_APP, permanent: false }]);
  });
  it('ninguna parroquia puede quedarse con esa dirección', () => {
    expect(revisarSlug('app', [])).toContain('reservada');
  });
  it('el QR es un trazo con margen de cuatro módulos', () => {
    expect(QR_LADO).toBe(37);
    expect(QR_TRAZO).toMatch(/^(M\d+ \d+h\d+v1h-\d+z)+$/);
    expect(QR_TRAZO.startsWith('M4 4h7v1h-7z')).toBe(true);
  });
});
