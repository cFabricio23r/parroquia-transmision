// Encabezado, portada y horario de la página de inicio.
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EncabezadoSitio } from '../../app/sitio/Encabezado';
import { Horario } from '../../app/sitio/Horario';
import { Portada } from '../../app/sitio/Portada';

const html = (e: ReactElement) => renderToStaticMarkup(e);
const h = html(
  <>
    <EncabezadoSitio enInicio />
    <Portada />
    <Horario />
  </>,
);

describe('parte de arriba del sitio', () => {
  it('tiene un solo h1, el de la maqueta', () => {
    expect(h.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(h).toContain('La misa de tu parroquia');
    expect(h).toContain('<em>en vivo</em>');
  });
  it('lleva a iniciar sesión desde el encabezado y desde la portada', () => {
    expect(h.match(/href="\/editor\/entrar"/g)!.length).toBeGreaterThanOrEqual(2);
  });
  it('navega a las tres secciones y tiene el botón de modo', () => {
    for (const n of ['#que-ofrece', '#como-funciona', '#vicaria', '#descarga']) expect(h).toContain(`href="${n}"`);
    expect(h).toMatch(/<header[\s>]/);
    expect(h).toMatch(/<nav[^>]*aria-label="/);
    expect(h).toMatch(/<button[^>]*type="button"[^>]*aria-label="Cambiar entre modo claro y oscuro"/);
  });
  it('da el crédito en el encabezado y en la portada', () => {
    expect(h.match(/aria-label="Hecho por Comunicaciones Parroquia Ciudad Arce"/g)!.length).toBeGreaterThanOrEqual(2);
  });
  it('fuera de la página de inicio, el encabezado lleva a las secciones de /', () => {
    const otra = html(<EncabezadoSitio />);
    for (const n of ['#que-ofrece', '#como-funciona', '#vicaria', '#descarga']) expect(otra).toContain(`href="/${n}"`);
  });
  it('la portada avisa a la vista que es un ejemplo y no una transmisión en directo', () => {
    expect(h).toMatch(/<b>Ejemplo<\/b> Así se ve una transmisión\. No es en directo\./);
  });
  it('la imagen de la portada es la misa con el rótulo real, y dice que es un ejemplo', () => {
    expect(h).toContain('src="/sitio/img/misa-evangelio.jpg"');
    expect(h).toMatch(/alt="[^"]*Santo Evangelio[^"]*"/);
    expect(h).toContain('Inmaculada Concepción de María, Ciudad Arce · ejemplo');
  });
  it('el horario es el habitual de Ciudad Arce', () => {
    expect(h).toMatch(/<h2[^>]*>Así transmite Ciudad Arce<\/h2>/);
    for (const hora of ['6:30 p. m.', '7:15 p. m.', '6:00 a. m.', '9:00 a. m.', '12:00 m.', '5:00 p. m.']) expect(h, hora).toContain(hora);
    expect(h).toContain('Hora Santa');
  });
});
