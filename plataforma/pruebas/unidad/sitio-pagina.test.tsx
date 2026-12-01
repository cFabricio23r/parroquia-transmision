// La página de inicio completa: estructura, enlaces, crédito y lo que no puede decir (spec: ejemplo fijo).
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PaginaInicio, { metadata } from '../../app/page';
import LayoutRaiz from '../../app/layout';
import { GALERIA } from '../../lib/sitio/contenido';
import { CONTACTO } from '../../lib/legal';
import { GUION_TEMA } from '../../lib/sitio/tema';

const h = renderToStaticMarkup(<PaginaInicio />);
// Solo el texto que se lee: sin guiones, sin etiquetas ni atributos.
const texto = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
// Lo que oye un lector de pantalla y no se ve: textos alternativos y nombres.
const atributos = [...h.matchAll(/\b(?:alt|aria-label|title)="([^"]*)"/g)].map((m) => m[1]).join(' | ');

describe('página de inicio', () => {
  it('tiene un h1, un main, un header y un footer', () => {
    expect(h.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(h.match(/<main[\s>]/g)).toHaveLength(1);
    expect(h.match(/<header[\s>]/g)).toHaveLength(1);
    expect(h.match(/<footer[\s>]/g)).toHaveLength(1);
    // React adelanta un <link rel="preload"> de la imagen de la portada; la raíz sigue siendo una sola.
    expect(h.match(/<div class="sitio">/g)).toHaveLength(1);
  });
  it('las cuatro secciones de la navegación existen', () => {
    for (const id of ['que-ofrece', 'como-funciona', 'vicaria', 'descarga']) expect(h).toContain(`id="${id}"`);
  });
  it('lleva a iniciar sesión desde el encabezado, la portada y la invitación', () => {
    expect(h.match(/href="\/editor\/entrar"/g)!.length).toBeGreaterThanOrEqual(3);
  });
  it('enlaza las páginas legales y el contacto', () => {
    for (const p of ['/privacidad', '/terminos', '/eliminar-datos']) expect(h).toContain(`href="${p}"`);
    expect(h).toContain(`href="${CONTACTO.href}"`);
  });
  it('da el crédito en el encabezado, la portada y el pie', () => {
    expect(h.match(/aria-label="Hecho por Comunicaciones Parroquia Ciudad Arce"/g)!.length).toBeGreaterThanOrEqual(3);
    expect(texto).toContain('Parroquia Inmaculada Concepción de María');
  });
  it('dice lo que promete la spec', () => {
    for (const frase of [
      'Todo lo que se ve en la transmisión',
      'Tres momentos, del escritorio al altar.',
      'Cada parroquia con su identidad.',
      'Tu parroquia puede ser la siguiente',
      '¿Ya tienes una invitación?',
    ]) {
      expect(texto, frase).toContain(frase);
    }
  });
  it('muestra las parroquias que ya la usan', () => {
    expect(texto).toContain('San Juan María Vianney');
    expect(texto).toContain('Ciudad Versailles, San Juan Opico');
    expect(h).toContain('/sitio/img/parroquia-vianney.png');
    expect(h.match(/>Publicada</g)).toHaveLength(2);
  });
  it('no dice nada falso: sin fechas, sin audiencia, sin «en vivo ahora», sin parroquias de ejemplo', () => {
    for (const mal of [
      'viendo',
      'noviembre',
      'Adviento',
      'San José',
      'Parroquia Prueba',
      'EN VIVO',
      'En vivo ahora',
      'Borrador',
      'Sin publicar',
      'coordinadora',
      'Carlos',
      ' 128',
    ]) {
      expect(texto, mal).not.toContain(mal);
      expect(atributos, mal).not.toContain(mal);
    }
    expect(atributos.length).toBeGreaterThan(400);
  });
  it('ofrece la app con el enlace propio y un QR con nombre', () => {
    expect(h).toMatch(/<a class="btn btn-primary btn-lg[^"]*" href="\/app"[^>]*>Descargar para Android/);
    expect(texto).toContain('Android 7 o más nuevo');
    expect(atributos).toContain('Código QR para descargar la app');
    expect(h.indexOf('id="descarga"')).toBeGreaterThan(h.indexOf('id="vicaria"'));
    expect(h.indexOf('id="descarga"')).toBeLessThan(h.indexOf('st-invitacion-titulo'));
  });
  it('quien no tiene invitación tiene un enlace para pedir acceso, y las ilustraciones se anuncian como tales', () => {
    expect(h).toMatch(new RegExp(`<a class="st-banda-contacto" href="${CONTACTO.href}"[^>]*>Escríbenos por Facebook para pedir acceso</a>`));
    expect(texto).toContain('Los dibujos de esta sección son ilustraciones');
    expect(atributos.match(/Dibujo ilustrativo/g)!.length).toBeGreaterThanOrEqual(4);
  });
  it('todas las imágenes tienen alt y están las seis pantallas de la galería', () => {
    expect(h.match(/<img\b/g)!.length).toBe(h.match(/<img\b[^>]*\balt="/g)!.length);
    for (const g of GALERIA) expect(h, g.img).toContain(`src="/sitio/img/${g.img}"`);
    expect(h.match(/<figure[\s>]/g)).toHaveLength(6);
  });
  it('no carga nada de otros sitios; el único enlace externo es el contacto', () => {
    const externos = [...h.matchAll(/(?:src|href|srcSet)="(https?:\/\/[^"]+)"/gi)].map((m) => m[1]);
    expect(externos.every((u) => u === CONTACTO.href)).toBe(true);
  });
  it('pone el modo guardado antes de pintar: el guion es lo primero del <body>, una sola vez', () => {
    // El guion ya no va en el marco del sitio: lo pone el layout raíz, para todas las rutas (también el editor).
    const doc = renderToStaticMarkup(<LayoutRaiz><PaginaInicio /></LayoutRaiz>);
    expect(doc).toContain(`<body><script>${GUION_TEMA}</script>`);
    expect(doc.split(GUION_TEMA)).toHaveLength(2);
    expect(doc.indexOf(GUION_TEMA)).toBeLessThan(doc.indexOf('<header'));
    expect(doc).toMatch(/^<html lang="es">/);
  });
  it('el layout raíz pone el guion aunque la página no sea del sitio público (rutas del editor)', () => {
    const doc = renderToStaticMarkup(<LayoutRaiz><main className="pv-acceso">x</main></LayoutRaiz>);
    expect(doc).toContain(`<body><script>${GUION_TEMA}</script><main class="pv-acceso">`);
  });
  it('tiene título, descripción e imagen para compartir', () => {
    expect(String(metadata.title)).toContain('Parroquia en Vivo');
    expect(String(metadata.description).length).toBeGreaterThan(60);
    expect(JSON.stringify(metadata.openGraph)).toContain('/sitio/img/compartir.jpg');
  });
});
