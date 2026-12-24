// «App y transmisión» sin autocompletado de Chrome (2026-11-23).
// Con un type="password" en la pantalla, Chrome la trata como login: llenaba el servidor con el correo guardado y
// la clave con la contraseña. autocomplete="off" no lo impide en campos de login (MDN). La clave va como texto
// tapado por CSS.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../app/editor/p/[slug]/ProveedorBorrador', () => ({
  useBorrador: () => ({ datos: { slug: 'prueba' }, recordarFormulario: () => {} }),
}));

const { SeccionAppTransmision } = await import('../../app/editor/p/[slug]/app-y-transmision/SeccionAppTransmision');

const html = renderToStaticMarkup(
  <SeccionAppTransmision inicial={{ ajustes: null, clave: null } as never} />,
);
const input = (id: string) => html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0] ?? '';

describe('App y transmisión: descarga de la app', () => {
  it('va arriba de todo, con el enlace propio, «Copiar enlace» y el QR', () => {
    expect(html).toMatch(/<a class="pv-boton pv-boton--primario" href="\/app" target="_blank" rel="noopener">/);
    expect(html).toContain('Descargar para Android');
    expect(html).toContain('Copiar enlace');
    expect(html).toContain('aria-label="Código QR para descargar la app"');
    expect(html.indexOf('apt-descarga')).toBeLessThan(html.indexOf('apt-facebook'));
  });
});

describe('App y transmisión: Chrome no autocompleta', () => {
  it('no hay ningún campo de contraseña', () => {
    expect(input('app-clave')).not.toBe('');
    expect(html).not.toContain('type="password"');
  });

  it('la clave es texto tapado, sin autocompletar ni corrector', () => {
    const c = input('app-clave');
    expect(c).toContain('type="text"');
    expect(c).toMatch(/class="[^"]*\bpv-campo-oculto\b/);
    expect(c).toContain('autoComplete="off"');
    expect(c).toContain('spellCheck="false"');
    expect(c).toContain('autoCapitalize="off"');
    expect(c).toContain('autoCorrect="off"');
  });

  it('el servidor no autocompleta', () => {
    expect(input('app-servidor')).toContain('autoComplete="off"');
  });

  it('el CSS tapa la clave', () => {
    const css = readFileSync(resolve(__dirname, '..', '..', 'app/estilos/componentes.css'), 'utf8');
    expect(css).toMatch(/\.pv-campo-oculto\s*\{[^}]*-webkit-text-security:\s*disc/);
  });
});

describe('App y transmisión: tarjeta «Clave de YouTube»', () => {
  const conYoutube = (youtube: { guardadaEn: string } | null) =>
    renderToStaticMarkup(<SeccionAppTransmision inicial={{ ajustes: null, clave: null, youtube } as never} />);

  it('sin clave guardada: campo vacío tapado y «Guardar clave», debajo de la clave de respaldo', () => {
    const h = conYoutube(null);
    expect(h).toContain('id="apt-youtube"');
    expect(h).toContain('Clave de YouTube');
    expect(h).toContain('La clave de transmisión de YouTube Studio. Usa una clave reutilizable, con inicio y fin automáticos. El título y la privacidad se eligen en YouTube Studio.');
    const campo = h.match(/<input[^>]*id="app-youtube-clave"[^>]*>/)?.[0] ?? '';
    expect(campo).toContain('type="text"');
    expect(campo).toMatch(/class="[^"]*\bpv-campo-oculto\b/);
    expect(campo).toContain('autoComplete="off"');
    expect(campo).not.toMatch(/value="[^"]/);
    expect(h.slice(h.indexOf('id="apt-youtube"'))).toContain('Guardar clave');
    expect(h.indexOf('id="apt-youtube"')).toBeGreaterThan(h.indexOf('id="apt-clave"'));
  });

  it('con clave guardada: puntos fijos y «guardada el …», nunca la clave', () => {
    const h = conYoutube({ guardadaEn: '2026-12-08T15:00:00Z' });
    const parte = h.slice(h.indexOf('id="apt-youtube"'));
    expect(parte).toContain('••••••••••••');
    expect(parte).toContain('Clave guardada el');
    expect(parte).not.toContain('id="app-youtube-clave"');
    expect(parte).toContain('Quitar');
  });
});

describe('App y transmisión: clave guardada sin servidor', () => {
  const con = (servidor: string | null, clave: { guardadaEn: string } | null) =>
    renderToStaticMarkup(
      <SeccionAppTransmision
        inicial={{ ajustes: { servidor, calidadDefecto: '720p', estiloFinal: 'azul' }, clave } as never}
      />,
    );
  const CLAVE = { guardadaEn: '2026-12-08T15:00:00Z' };

  it('avisa que falta el servidor', () => {
    const h = con(null, CLAVE);
    expect(h).toContain('Falta el servidor');
    expect(h.indexOf('Falta el servidor')).toBeLessThan(h.indexOf('id="apt-youtube"'));
  });

  it('no avisa con servidor, ni sin clave', () => {
    expect(con('rtmps://live-api-s.facebook.com:443/rtmp/', CLAVE)).not.toContain('Falta el servidor');
    expect(con(null, null)).not.toContain('Falta el servidor');
  });
});
