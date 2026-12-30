// Páginas públicas que pide Meta para pasar la app «Parroquia en Vivo» a modo Live (2026-11-27):
// política de privacidad, condiciones del servicio e instrucciones para eliminar datos.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Privacidad from '../../app/(legal)/privacidad/page';
import Terminos from '../../app/(legal)/terminos/page';
import EliminarDatos from '../../app/(legal)/eliminar-datos/page';
import LayoutRaiz from '../../app/layout';
import { CONTACTO, ACTUALIZADO } from '../../lib/legal';
import { GUION_TEMA } from '../../lib/sitio/tema';

const paginas = [
  ['privacidad', Privacidad, 'Política de privacidad'],
  ['terminos', Terminos, 'Condiciones del servicio'],
  ['eliminar-datos', EliminarDatos, 'Cómo eliminar tus datos'],
] as const;

describe('páginas legales', () => {
  it.each(paginas)('%s: un solo h1, fecha, correo de contacto y enlaces a las otras dos', (ruta, Pagina, titulo) => {
    const h = renderToStaticMarkup(<Pagina />);
    expect(h.match(/<h1[ >]/g)).toHaveLength(1);
    expect(h).toContain(`>${titulo}</h1>`);
    expect(h).toContain(ACTUALIZADO);
    expect(h).toContain(`href="${CONTACTO.href}"`);
    expect(h).toContain('<main');
    for (const [otra] of paginas) if (otra !== ruta) expect(h).toContain(`href="/${otra}"`);
  });

  it.each(paginas)('%s: usa el aspecto del sitio público, con su encabezado, su pie y el crédito', (_ruta, Pagina) => {
    const h = renderToStaticMarkup(<Pagina />);
    expect(h.match(/<div class="sitio">/g)).toHaveLength(1);
    expect(h).toContain('<main class="st-legal">');
    expect(h.match(/<header[\s>]/g)).toHaveLength(1);
    expect(h.match(/<footer[\s>]/g)).toHaveLength(1);
    expect(h.match(/aria-label="Hecho por Comunicaciones Parroquia Ciudad Arce"/g)!.length).toBeGreaterThanOrEqual(2);
    expect(h).toContain('href="/editor/entrar"');
    expect(h).toContain('href="/#que-ofrece"');
    expect(h).toContain('aria-label="Cambiar entre modo claro y oscuro"');
    expect(h).not.toContain('pv-');
  });

  it.each(paginas)('%s: el modo guardado se pone antes de pintar (el guion es lo primero del <body>, una sola vez)', (_ruta, Pagina) => {
    // El guion ya no va en el marco del sitio: lo pone el layout raíz, para todas las rutas.
    const doc = renderToStaticMarkup(<LayoutRaiz><Pagina /></LayoutRaiz>);
    expect(doc).toContain(`<body><script>${GUION_TEMA}</script>`);
    expect(doc.split(GUION_TEMA)).toHaveLength(2);
    expect(doc.indexOf(GUION_TEMA)).toBeLessThan(doc.indexOf('<header'));
  });

  it('el contacto es un enlace https o un mailto válido', () => {
    expect(CONTACTO.href).toMatch(/^(https:\/\/\S+|mailto:[^\s@]+@[^\s@]+\.[a-z]{2,})$/i);
  });

  it('privacidad nombra lo que se guarda de Facebook y que el token no sale del servidor', () => {
    const h = renderToStaticMarkup(<Privacidad />);
    expect(h).toContain('cifrad');
    expect(h).toContain('No vendemos');
    expect(h).toContain('href="/eliminar-datos"');
  });

  it('privacidad explica los reportes de transmisión: qué guardan, quién los sube y cuánto duran', () => {
    const h = renderToStaticMarkup(<Privacidad />).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    for (const t of [
      'Reportes de transmisión: quién transmitió, cuándo empezó y terminó, las escenas, rótulos y títulos que se usaron, los cortes de señal, si se silenció el micrófono, la velocidad del internet, y la batería y la temperatura del teléfono. No guardan el video, el sonido ni los comentarios.',
      'El registro técnico detallado se guarda en el propio celular y solo sale de él si tú decides compartirlo. Al terminar, la app sube a la plataforma un reporte de la transmisión.',
      'Los reportes de transmisión se borran a los 12 meses; la parroquia puede borrarlos antes.',
    ])
      expect(h).toContain(t);
    expect(ACTUALIZADO).toBe('30 de diciembre de 2026');
  });

  it('privacidad explica la cámara, el micrófono y la transmisión en segundo plano (lo pide Google Play)', () => {
    const h = renderToStaticMarkup(<Privacidad />).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    for (const t of ['solo desde que tocas «Iniciar transmisión»', 'No los guardamos en nuestros servidores', 'hay una notificación fija', 'YouTube'])
      expect(h).toContain(t);
  });

  it('eliminar-datos nombra los reportes', () => {
    expect(renderToStaticMarkup(<EliminarDatos />).replace(/\s+/g, ' ')).toContain('y quitamos tu nombre de los reportes de transmisión');
  });

  it('eliminar-datos explica los tres caminos: desconectar, quitar la app en Facebook y escribir', () => {
    const h = renderToStaticMarkup(<EliminarDatos />);
    expect(h).toContain('Desconectar');
    expect(h).toContain('Integraciones comerciales');
    expect(h).toContain(`href="${CONTACTO.href}"`);
    expect(h).toContain('Eliminar mis datos');
  });
});
