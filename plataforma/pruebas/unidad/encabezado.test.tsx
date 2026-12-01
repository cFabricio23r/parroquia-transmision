// Encabezado y marcos (plan 2, tarea 4).
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Encabezado } from '../../app/componentes/Encabezado';
import { MarcoAcceso } from '../../app/componentes/MarcoAcceso';
import { MarcoPagina } from '../../app/componentes/MarcoPagina';
import { TarjetaAcceso } from '../../app/componentes/TarjetaAcceso';

const html = (e: ReactElement) => renderToStaticMarkup(e);

describe('Encabezado', () => {
  it('Encabezado de acceso: marca Visor, título y subtítulo; sin usuario', () => {
    const h = html(<Encabezado />);
    // La marca Visor (decorativa) reemplaza al logo PNG: el nombre lo da el texto.
    expect(h).not.toContain('<img');
    expect(h).not.toContain('data:image/png');
    expect(h).toMatch(/<svg[^>]*viewBox="0 0 120 120"[^>]*aria-hidden="true"/);
    expect(h).toContain('Parroquia <em>en Vivo</em>');
    expect(h).toContain('pv-encabezado-titulo');
    expect(h).toContain('<span class="pv-encabezado-sub">Comunicaciones Parroquia Ciudad Arce</span>');
    expect(h).not.toContain('Pastoral de Comunicaciones');
    expect(h).not.toContain('/editor/cuenta');
    expect(h).not.toContain('href="/editor"');
    expect(h).not.toContain('pv-usuario');
    expect(h).toMatch(/^<header class="pv-encabezado">/);
  });
  it('el botón de modo está siempre, con o sin usuario, con las clases del editor', () => {
    for (const h of [html(<Encabezado />), html(<Encabezado usuario={{ etiqueta: 'Ana · Coordinador', inicial: 'A' }} />)]) {
      expect(h).toMatch(/<button type="button" class="pv-boton pv-boton--secundario pv-boton-icono" aria-label="Cambiar entre modo claro y oscuro"/);
      expect((h.match(/Cambiar entre modo claro y oscuro/g) ?? []).length).toBe(1);
    }
  });
  it('Encabezado con usuario enlaza a Mi cuenta', () => {
    const h = html(<Encabezado usuario={{ etiqueta: 'Fabricio · Coordinador', inicial: 'F' }} enlaceInicio />);
    expect(h).toContain('href="/editor/cuenta"');
    expect(h).toContain('aria-label="Mi cuenta: Fabricio · Coordinador"');
    expect(h).toContain('href="/editor"');
    expect(h).toContain('>F</span>');
    expect(h).toContain('<span class="pv-usuario-etiqueta">Fabricio · Coordinador</span>');
  });
  it('variante editor con chip antes de la etiqueta', () => {
    const h = html(<Encabezado variante="editor" chip={<span className="x">chip</span>} usuario={{ etiqueta: 'María López · Coordinador', inicial: 'M' }} />);
    expect(h).toContain('pv-usuario--editor');
    expect(h.indexOf('chip')).toBeLessThan(h.indexOf('María López'));
  });
  it('«Revisar y publicar» solo con `publicar`: enlaza a esa ruta, entre el chip y el botón de modo', () => {
    const usuario = { etiqueta: 'María López · Coordinador', inicial: 'M' };
    const sin = html(<Encabezado variante="editor" usuario={usuario} />);
    expect(sin).not.toContain('Revisar y publicar');
    const h = html(
      <Encabezado variante="editor" chip={<span className="x">chip</span>} usuario={usuario} publicar={{ href: '/editor/p/san-jose/publicar' }} />,
    );
    expect(h).toMatch(/<a[^>]*class="pv-boton pv-boton--primario pv-encabezado-publicar"[^>]*>Revisar y publicar<\/a>/);
    expect(h).toMatch(/<a[^>]*href="\/editor\/p\/san-jose\/publicar"[^>]*>Revisar y publicar<\/a>/);
    expect(h).not.toMatch(/<a[^>]*aria-current="page"[^>]*>Revisar y publicar<\/a>/);
    const orden = ['class="x"', 'Revisar y publicar', 'Cambiar entre modo claro y oscuro', 'Mi cuenta: María López'].map((t) => h.indexOf(t));
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
    // En la propia página de Publicar el botón se marca como la página actual.
    const actual = html(<Encabezado variante="editor" usuario={usuario} publicar={{ href: '/editor/p/san-jose/publicar', actual: true }} />);
    expect(actual).toMatch(/<a[^>]*aria-current="page"[^>]*>Revisar y publicar<\/a>/);
  });
  it('fuera del editor (variante general) no se dibuja el chip, como siempre', () => {
    const h = html(<Encabezado usuario={{ etiqueta: 'Ana · Coordinador', inicial: 'A' }} chip={<span className="x">chip</span>} enlaceInicio />);
    expect(h).not.toContain('class="x"');
    expect(h).not.toContain('Revisar y publicar');
  });
});

describe('Marcos', () => {
  it('MarcoAcceso: encabezado sin usuario y main centrado', () => {
    const h = html(<MarcoAcceso>hola</MarcoAcceso>);
    // El <main> es el destino de «Saltar al contenido» (id y tabindex -1).
    expect(h).toContain('<main id="pv-contenido" tabindex="-1" class="pv-acceso">hola</main>');
    expect(h).not.toContain('pv-usuario');
  });
  it('MarcoAcceso: dos columnas, el formulario primero y después el panel de marca', () => {
    const h = html(<MarcoAcceso>hola</MarcoAcceso>);
    expect(h).toContain('<div class="pv-acceso-marco"><main id="pv-contenido" tabindex="-1" class="pv-acceso">hola</main><aside class="pv-acceso-panel"');
    const panel = h.slice(h.indexOf('<aside'));
    expect(panel).toContain('aria-label="Parroquia en Vivo"');
    expect(panel).toMatch(/<svg[^>]*viewBox="0 0 120 120"/);
    expect(panel).toContain('La misa de tu parroquia, <em>en vivo</em> desde un celular.');
    expect(panel).toContain('src="/sitio/img/misa-evangelio-chica.jpg"');
    expect(panel).toMatch(/<img[^>]*alt="[^"]+"/);
    // El pie de la foto dice que es un ejemplo.
    expect(panel).toMatch(/<figcaption[^>]*>Ejemplo[^<]*<\/figcaption>/);
    expect(panel).toContain('aria-label="Hecho por Comunicaciones Parroquia Ciudad Arce"');
    // Un solo <main> y un solo encabezado.
    expect((h.match(/<main/g) ?? []).length).toBe(1);
    expect((h.match(/<header/g) ?? []).length).toBe(1);
  });
  it('TarjetaAcceso con ancho y separación', () => {
    expect(html(<TarjetaAcceso ancho={480} separacion={12}>x</TarjetaAcceso>)).toBe(
      '<div class="pv-tarjeta-acceso pv-tarjeta-acceso--480 pv-tarjeta-acceso--sep-12">x</div>',
    );
    expect(html(<TarjetaAcceso>x</TarjetaAcceso>)).toBe('<div class="pv-tarjeta-acceso pv-tarjeta-acceso--440 pv-tarjeta-acceso--sep-18">x</div>');
  });
  it('MarcoPagina: encabezado con usuario y enlace al inicio', () => {
    const h = html(<MarcoPagina usuario={{ etiqueta: 'a@x.org · Coordinador', inicial: 'A' }}>contenido</MarcoPagina>);
    expect(h).toContain('href="/editor/cuenta"');
    expect(h).toContain('href="/editor"');
    expect(h).toContain('contenido');
  });
  it('MarcoPagina: al pie, el crédito con el isotipo', () => {
    const h = html(<MarcoPagina usuario={{ etiqueta: 'a@x.org · Coordinador', inicial: 'A' }}>contenido</MarcoPagina>);
    expect(h).toContain('contenido<footer class="pv-pie-pagina">');
    expect(h).toContain('aria-label="Hecho por Comunicaciones Parroquia Ciudad Arce"');
  });
});
