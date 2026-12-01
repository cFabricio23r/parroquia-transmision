// Variables, fuentes y logo de la base visual. Rediseño del editor (2026-11-30): la paleta de la página de
// inicio en claro y oscuro, Hanken Grotesk + Newsreader, radios 4/8/12, y ningún color fijo en las hojas pv-.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALT_LOGO_PASTORAL, LOGO_PASTORAL } from '../../lib/marca';

const raiz = resolve(__dirname, '..', '..');
const leer = (ruta: string) => readFileSync(resolve(raiz, ruta), 'utf8');
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** [variable, claro, oscuro] — tabla «Tokens (exact values)» del plan. */
const COLORES: [string, string, string][] = [
  ['--pv-fondo', '#F4FBFF', '#061224'],
  ['--pv-superficie', '#FFFFFF', '#0C1B33'],
  ['--pv-superficie-2', '#EAF3FB', '#122543'],
  ['--pv-texto', '#0F1726', '#F1F6FB'],
  ['--pv-texto-medio', '#24344D', '#C9D6E6'],
  ['--pv-texto-suave', '#51607A', '#9DB0C8'],
  ['--pv-borde', '#D9E7F5', '#1C3155'],
  ['--pv-borde-fuerte', '#7E93AD', '#4A6796'],
  ['--pv-primario', '#0B4EA2', '#61C2E6'],
  ['--pv-primario-encima', '#093F85', '#84D1EE'],
  ['--pv-sobre-primario', '#FFFFFF', '#051733'],
  ['--pv-primario-suave', '#DFF4FC', '#0F3050'],
  ['--pv-primario-texto', '#0B4EA2', '#7CCDEC'],
  ['--pv-info-fondo', '#DFF4FC', '#0F3050'],
  ['--pv-info-texto', '#0B4EA2', '#7CCDEC'],
  ['--pv-miniatura', '#EAF3FB', '#122543'],
  ['--pv-campo-lectura', '#EAF3FB', '#122543'],
  ['--pv-interruptor-apagado', '#7E93AD', '#4A6796'],
  ['--pv-verde', '#0B6B45', '#4FCB97'],
  ['--pv-verde-chip', '#E3F4EC', '#0C2A2A'],
  ['--pv-verde-chip-texto', '#0B6B45', '#4FCB97'],
  ['--pv-ambar', '#8F4A06', '#F0A04A'],
  ['--pv-ambar-oscuro', '#8F4A06', '#F0A04A'],
  ['--pv-ambar-chip', '#FBE6CC', '#2B2114'],
  ['--pv-ambar-chip-texto', '#8F4A06', '#F0A04A'],
  ['--pv-rojo', '#B3261E', '#FF8F88'],
  ['--pv-rojo-texto', '#B3261E', '#FF8F88'],
  ['--pv-rojo-borde', '#F3B8B3', '#6B2A2A'],
  ['--pv-rojo-fondo', '#FCE9E6', '#33161C'],
  ['--pv-gris', '#7E93AD', '#4A6796'],
  ['--pv-gris-chip', '#EAF3FB', '#122543'],
  ['--pv-gris-chip-texto', '#24344D', '#C9D6E6'],
  ['--pv-velo', 'rgba(5,23,51,.5)', 'rgba(2,8,20,.74)'],
  ['--pv-sombra-acceso', '0 1px 2px rgba(5,23,51,.05), 0 12px 28px -14px rgba(5,23,51,.18)', '0 16px 40px -12px rgba(2,8,20,.7), inset 0 1px 0 rgba(255,255,255,.05)'],
  ['--pv-sombra-dialogo', '0 20px 50px rgba(5,23,51,.25)', '0 24px 60px rgba(2,8,20,.8)'],
  ['--pv-encabezado', '#FFFFFF', '#061224'],
  ['--pv-perilla', '#FFFFFF', '#FFFFFF'],
  ['--pv-dialogo', '#FFFFFF', '#122543'],
  ['--pv-dialogo-borde', '#D9E7F5', '#4A6796'],
  ['--pv-sombra-segmento', 'rgba(0,0,0,.2)', 'rgba(0,0,0,.2)'],
  ['--pv-ver-logo-oscuro', 'none', 'block'],
  ['--pv-ver-logo-claro', 'block', 'none'],
  ['--pv-iso-a', '#0B4EA2', '#F1F6FB'],
  ['--pv-iso-b', '#0A90D1', '#F1F6FB'],
  ['--pv-vivo', '#D92D20', '#FF5449'],
];

/** Variables que valen lo mismo en los dos modos: se declaran una sola vez, en :root. */
const FIJAS: [string, string][] = [
  ['--pv-encabezado-sub', 'var(--pv-texto-suave)'],
  ['--pv-avatar', 'var(--pv-primario-suave)'],
  ['--pv-menu-activo', 'var(--pv-superficie-2)'],
  ['--pv-radio-chico', '4px'],
  ['--pv-radio-medio', '8px'],
  ['--pv-radio-grande', '12px'],
  ['--pv-letra', "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif"],
  ['--pv-letra-titulo', "'Newsreader', Georgia, 'Times New Roman', serif"],
  // Las marcas (Visor, isotipo, crédito) leen las variables --st- de la página de inicio: en el editor
  // apuntan a las --pv-, así siguen el modo con los mismos componentes.
  ['--st-primario', 'var(--pv-primario)'],
  ['--st-tinta', 'var(--pv-texto)'],
  ['--st-tinta-media', 'var(--pv-texto-medio)'],
  ['--st-tinta-suave', 'var(--pv-texto-suave)'],
  ['--st-linea-2', 'var(--pv-borde-fuerte)'],
  ['--st-vivo', 'var(--pv-vivo)'],
  ['--st-iso-a', 'var(--pv-iso-a)'],
  ['--st-iso-b', 'var(--pv-iso-b)'],
];

/** El cuerpo `{ … }` del primer bloque cuyo selector contiene `selector` (sin bloques anidados dentro). */
function bloque(css: string, selector: string): string {
  const i = css.indexOf(selector);
  if (i < 0) return '';
  const abre = css.indexOf('{', i);
  return css.slice(abre + 1, css.indexOf('}', abre));
}
const declara = (cuerpo: string, nombre: string, valor: string) =>
  new RegExp(`${escapar(nombre)}:\\s*${escapar(valor)}\\s*;`).test(cuerpo);

describe('tokens.css', () => {
  const css = leer('app/estilos/tokens.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const claro = bloque(css, ':root');
  const claroForzado = bloque(css, 'html[data-st-tema="claro"]');
  const medio = css.slice(Math.max(0, css.indexOf('@media (prefers-color-scheme: dark)')));
  const oscuroSistema = bloque(medio, 'html:not([data-st-tema])');
  const oscuroForzado = bloque(css, 'html[data-st-tema="oscuro"]');

  it('tiene los cuatro bloques: claro, claro forzado, oscuro del sistema y oscuro forzado', () => {
    expect(claro).not.toBe('');
    expect(claroForzado).not.toBe('');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(oscuroSistema).not.toBe('');
    expect(oscuroForzado).not.toBe('');
  });

  for (const [nombre, valorClaro, valorOscuro] of COLORES) {
    it(`${nombre}: ${valorClaro} en claro, ${valorOscuro} en oscuro`, () => {
      expect(declara(claro, nombre, valorClaro), ':root').toBe(true);
      expect(declara(claroForzado, nombre, valorClaro), 'claro forzado').toBe(true);
      expect(declara(oscuroSistema, nombre, valorOscuro), 'oscuro del sistema').toBe(true);
      expect(declara(oscuroForzado, nombre, valorOscuro), 'oscuro forzado').toBe(true);
    });
  }

  for (const [nombre, valor] of FIJAS) {
    it(`${nombre}: ${valor}`, () => {
      expect(declara(claro, nombre, valor)).toBe(true);
    });
  }

  it('color-scheme en cada bloque, para que los controles del navegador sigan el modo', () => {
    expect(claro).toMatch(/color-scheme:\s*light;/);
    expect(claroForzado).toMatch(/color-scheme:\s*light;/);
    expect(oscuroSistema).toMatch(/color-scheme:\s*dark;/);
    expect(oscuroForzado).toMatch(/color-scheme:\s*dark;/);
  });

  it('los dos bloques oscuros son iguales', () => {
    const limpio = (s: string) => s.replace(/\s+/g, ' ').trim();
    expect(limpio(oscuroSistema)).toBe(limpio(oscuroForzado));
  });
});

describe('fuentes.css', () => {
  const css = leer('app/estilos/fuentes.css');
  it('Montserrat 500 a 900 servida desde el propio sitio (la lista de letras la muestra)', () => {
    for (const peso of [500, 600, 700, 800, 900]) {
      expect(css).toContain(`url('/fuentes/montserrat-latin-${peso}-normal.woff2') format('woff2')`);
      expect(css).toMatch(new RegExp(`font-weight:\\s*${peso};`));
    }
    expect((css.match(/font-family: 'Montserrat'/g) ?? []).length).toBe(5);
    expect(css).toContain('font-display: swap');
    expect(css).not.toContain('googleapis');
  });
  // Diseños de rótulo: la lista de tipografías del editor muestra cada opción en su letra.
  const ROTULO: [string, string][] = [
    ['Lora', 'lora-latin-700-normal.woff2'],
    ['SourceSans', 'source-sans-3-latin-700-normal.woff2'],
    ['Cinzel', 'cinzel-latin-700-normal.woff2'],
    ['Playfair', 'playfair-display-latin-700-normal.woff2'],
    ['EBGaramond', 'eb-garamond-latin-700-normal.woff2'],
    ['Merriweather', 'merriweather-latin-700-normal.woff2'],
    ['Nunito', 'nunito-latin-800-normal.woff2'],
    ['Oswald', 'oswald-latin-600-normal.woff2'],
  ];
  /** Las letras de la interfaz: [familia, estilo, peso, archivo en /sitio/fuentes]. */
  const INTERFAZ: [string, string, number, string][] = [
    ['Hanken Grotesk', 'normal', 400, 'hanken-grotesk-latin-400-normal.woff2'],
    ['Hanken Grotesk', 'normal', 500, 'hanken-grotesk-latin-500-normal.woff2'],
    ['Hanken Grotesk', 'normal', 600, 'hanken-grotesk-latin-600-normal.woff2'],
    ['Hanken Grotesk', 'normal', 700, 'hanken-grotesk-latin-700-normal.woff2'],
    ['Newsreader', 'normal', 600, 'newsreader-latin-600-normal.woff2'],
    ['Newsreader', 'italic', 500, 'newsreader-latin-500-italic.woff2'],
  ];
  it('las 8 tipografías del rótulo, desde el propio sitio y con font-display: swap', () => {
    // 5 Montserrat + las del rótulo + Vibes (la cursiva de las pantallas) + las 6 de la interfaz
    const total = 5 + ROTULO.length + 1 + INTERFAZ.length;
    expect((css.match(/@font-face/g) ?? []).length).toBe(total);
    expect((css.match(/font-display: swap/g) ?? []).length).toBe(total);
    for (const [familia, archivo] of ROTULO) {
      expect(css).toContain(`font-family: '${familia}'`);
      expect(css).toContain(`url('/fuentes/${archivo}') format('woff2')`);
      expect(() => readFileSync(resolve(raiz, '..', 'vicaria', 'fuentes', archivo))).not.toThrow();
    }
  });
  it('Hanken Grotesk 400 a 700 y Newsreader 600 + 500 cursiva, desde /sitio/fuentes', () => {
    const caras = css.split('@font-face').slice(1);
    for (const [familia, estilo, peso, archivo] of INTERFAZ) {
      const cara = caras.find((c) => c.includes(`url('/sitio/fuentes/${archivo}') format('woff2')`));
      expect(cara, archivo).toBeDefined();
      expect(cara).toContain(`font-family: '${familia}'`);
      expect(cara).toMatch(new RegExp(`font-style:\\s*${estilo};`));
      expect(cara).toMatch(new RegExp(`font-weight:\\s*${peso};`));
      expect(() => readFileSync(resolve(raiz, 'estaticos', 'sitio', 'fuentes', archivo)), archivo).not.toThrow();
    }
  });
  it('Vibes (Great Vibes), para la lista «Letra de la frase» de Pantallas', () => {
    expect(css).toContain("font-family: 'Vibes'");
    expect(css).toContain("url('/fuentes/great-vibes-latin-400-normal.woff2') format('woff2')");
    expect(() => readFileSync(resolve(raiz, '..', 'vicaria', 'fuentes', 'great-vibes-latin-400-normal.woff2'))).not.toThrow();
  });
  it('las cinco fuentes existen en vicaria/fuentes (copiar-vicaria las lleva a public/)', () => {
    for (const peso of [500, 600, 700, 800, 900]) {
      expect(() => readFileSync(resolve(raiz, '..', 'vicaria', 'fuentes', `montserrat-latin-${peso}-normal.woff2`))).not.toThrow();
    }
  });
});

describe('base.css', () => {
  const css = leer('app/estilos/base.css');
  it('fondo, texto, fuente, foco visible y solo-lectores', () => {
    expect(css).toMatch(/background:\s*var\(--pv-fondo\)/);
    expect(css).toMatch(/body\s*\{[^}]*font-family:\s*var\(--pv-letra\)/);
    expect(css).not.toContain('Montserrat');
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--pv-primario\)/);
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline-offset:\s*2px/);
    expect(css).toMatch(/\.pv-solo-lectores\s*\{[^}]*clip-path:\s*inset\(50%\)/);
  });
  it('respeta prefers-reduced-motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});

describe('marca', () => {
  it('el logo es el PNG de vicaria/ciudad-arce/medios/logo-blanco.png, byte a byte', () => {
    expect(LOGO_PASTORAL.startsWith('data:image/png;base64,')).toBe(true);
    const bytes = Buffer.from(LOGO_PASTORAL.slice('data:image/png;base64,'.length), 'base64');
    const original = readFileSync(resolve(raiz, '..', 'vicaria', 'ciudad-arce', 'medios', 'logo-blanco.png'));
    expect(bytes.equals(original)).toBe(true);
    expect(ALT_LOGO_PASTORAL).toBe('Logo de la Pastoral de Comunicaciones');
  });
});

describe('zona de toque de 44 px en enlaces y «Mostrar contraseña» (plan 2, ronda 2)', () => {
  const css = leer('app/estilos/componentes.css');
  const regla = (selector: string) => css.match(new RegExp(String.raw`${escapar(selector)}\s*\{([^}]*)\}`))?.[1] ?? '';
  it('.pv-enlace tiene un ::after invisible de 44 px de alto, centrado', () => {
    expect(regla('.pv-enlace')).toMatch(/position:\s*relative/);
    const after = regla('.pv-enlace::after');
    expect(after).toMatch(/content:\s*''/);
    expect(after).toMatch(/position:\s*absolute/);
    expect(after).toMatch(/height:\s*44px/);
  });
  it('«Mostrar» va dentro del campo: 28 px dibujados y 44 de zona de toque', () => {
    expect(regla('.pv-mostrar-clave')).toMatch(/min-height:\s*28px/);
    expect(regla('.pv-mostrar-clave::after')).toMatch(/inset:\s*-8px 0/);
    expect(regla('.pv-campo-clave')).toMatch(/gap:\s*6px/);
  });
});

// ---- Rediseño: ningún color fijo fuera de tokens.css ----

/** Las hojas con clases del editor (todo lo que importan app/editor y app/componentes), menos tokens y fuentes. */
const HOJAS = [
  'app/estilos/base.css',
  'app/estilos/componentes.css',
  'app/estilos/marco.css',
  'app/estilos/editor-marco.css',
  'app/estilos/editor-estilo.css',
  'app/estilos/fiel-parroquia.css',
  'app/estilos/fiel-pantallas.css',
  'app/estilos/fiel-semana.css',
  'app/estilos/fiel-general.css',
  'app/estilos/facebook.css',
  'app/estilos/reportes.css',
  'app/estilos/publicar.css',
  'app/estilos/admin.css',
];

/**
 * Colores fijos permitidos, cada uno con su razón. Son colores de lo que sale al aire: el fondo que se ve
 * detrás de una vista previa o miniatura (una página real, con su propio aspecto) mientras carga o donde es
 * transparente. No siguen el modo claro/oscuro a propósito.
 */
const PERMITIDOS: Record<string, string> = {
  '#0c3562': 'fondo fijo detrás de las vistas previas (página real al aire, capa de rótulos transparente): el azul de siempre',
  '#4b0f18': 'fondo de la miniatura de una pantalla al aire mientras carga (el oscuro de la parroquia de ejemplo)',
  '#3b4a5c': 'fondo de la miniatura «En vivo»: hace de cámara detrás de los rótulos',
};

const RE_COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g;
const sinComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

describe('hojas pv-: sin colores fijos', () => {
  for (const hoja of HOJAS) {
    it(`${hoja}: todo color sale de una variable --pv-`, () => {
      const fijos = (sinComentarios(leer(hoja)).match(RE_COLOR) ?? []).map((c) => c.toLowerCase()).filter((c) => !(c in PERMITIDOS));
      expect(fijos).toEqual([]);
    });
    it(`${hoja}: sin nombres de color (white, black) ni Montserrat como letra de la interfaz`, () => {
      const css = sinComentarios(leer(hoja));
      expect(css).not.toMatch(/:\s*(white|black)\b/);
      expect(css).not.toContain('Montserrat');
    });
  }
  it('cada color permitido se usa de verdad (la lista no guarda sobrantes)', () => {
    const todo = HOJAS.map((h) => sinComentarios(leer(h)).toLowerCase()).join('\n');
    for (const color of Object.keys(PERMITIDOS)) expect(todo, color).toContain(color);
  });
  it('la lista cubre todas las hojas que importa el editor', () => {
    const importadas = [
      leer('app/editor/layout.tsx'),
      leer('app/editor/admin/layout.tsx'),
      leer('app/editor/p/[slug]/publicar/page.tsx'),
    ].join('\n');
    const nombres = [...importadas.matchAll(/estilos\/([a-z-]+\.css)/g)].map((m) => m[1]).filter((n) => n !== 'tokens.css' && n !== 'fuentes.css');
    for (const n of nombres) expect(HOJAS).toContain(`app/estilos/${n}`);
    expect(nombres.length).toBeGreaterThanOrEqual(8);
  });
});

describe('formas del rediseño', () => {
  const css = leer('app/estilos/componentes.css');
  const reglaDe = (hoja: string, selector: string) =>
    hoja.match(new RegExp(String.raw`(?:^|\n)${escapar(selector)}\s*\{([^}]*)\}`))?.[1] ?? '';
  const regla = (selector: string) => reglaDe(css, selector);
  it('botones de 40 px (44 en pantallas angostas), radio medio; primario con su texto y su hover', () => {
    expect(regla('.pv-boton')).toMatch(/min-height:\s*40px/);
    expect(regla('.pv-boton')).toMatch(/border-radius:\s*var\(--pv-radio-medio\)/);
    expect(css).toMatch(/@media \(max-width: 720px\)\s*\{\s*\.pv-boton\s*\{[^}]*min-height:\s*44px/);
    expect(regla('.pv-boton--primario')).toMatch(/background:\s*var\(--pv-primario\)/);
    expect(regla('.pv-boton--primario')).toMatch(/color:\s*var\(--pv-sobre-primario\)/);
    expect(css).toMatch(/\.pv-boton--primario:hover[^{]*\{[^}]*background:\s*var\(--pv-primario-encima\)/);
    expect(regla('.pv-boton--secundario')).toMatch(/background:\s*transparent/);
    expect(regla('.pv-boton--secundario')).toMatch(/border:\s*1px solid var\(--pv-borde-fuerte\)/);
  });
  it('campos de 40 px con borde fuerte y el fondo de la página', () => {
    const campo = css.match(/\.pv-campo-control,\s*\.pv-campo-select\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(campo).toMatch(/min-height:\s*40px/);
    expect(campo).toMatch(/border:\s*1px solid var\(--pv-borde-fuerte\)/);
    expect(campo).toMatch(/background:\s*var\(--pv-fondo\)/);
    expect(campo).toMatch(/border-radius:\s*var\(--pv-radio-medio\)/);
  });
  it('chips discretos: radio chico, borde de 1 px y un punto del color del estado', () => {
    expect(regla('.pv-chip')).toMatch(/border-radius:\s*var\(--pv-radio-chico\)/);
    expect(regla('.pv-chip')).toMatch(/border:\s*1px solid/);
    expect(regla('.pv-chip::before')).toMatch(/border-radius:\s*50%/);
    expect(regla('.pv-chip::before')).toMatch(/background:\s*currentColor/);
  });
  it('tarjetas y diálogos con radio grande y su fondo; la cabecera de la tabla, sin fondo y con la línea fuerte', () => {
    expect(regla('.pv-tarjeta')).toMatch(/border-radius:\s*var\(--pv-radio-grande\)/);
    expect(regla('.pv-tarjeta')).toMatch(/background:\s*var\(--pv-superficie\)/);
    expect(regla('.pv-dialogo')).toMatch(/border-radius:\s*var\(--pv-radio-grande\)/);
    expect(regla('.pv-dialogo')).toMatch(/background:\s*var\(--pv-dialogo\)/);
    expect(regla('.pv-tabla-cabecera')).toMatch(/border-bottom-color:\s*var\(--pv-borde-fuerte\)/);
  });
  it('los títulos de página van en Newsreader 600', () => {
    const titulos: [string, string][] = [
      ['app/estilos/marco.css', '.pv-titulo-acceso'],
      ['app/estilos/marco.css', '.pv-cuenta-titulo'],
      ['app/estilos/marco.css', '.pv-elegir-titulo'],
      ['app/estilos/marco.css', '.pv-muestrario-titulo'],
      ['app/estilos/editor-marco.css', '.pv-seccion-titulo'],
      ['app/estilos/admin.css', '.pv-admin-titulo'],
    ];
    for (const [hoja, selector] of titulos) {
      const r = reglaDe(leer(hoja), selector);
      expect(r, selector).toMatch(/font-family:\s*var\(--pv-letra-titulo\)/);
      expect(r, selector).toMatch(/font-weight:\s*600/);
      expect(r, selector).toMatch(/letter-spacing:\s*-0?\.015em/);
    }
  });
  it('ningún peso 800 o 900 queda en las hojas (los fuertes son 700)', () => {
    for (const hoja of HOJAS) expect(leer(hoja), hoja).not.toMatch(/font-weight:\s*[89]00/);
  });
  it('la franja ya no pinta texto blanco fijo: usa las variables', () => {
    const marco = leer('app/estilos/marco.css');
    const r = reglaDe(marco, '.pv-encabezado');
    expect(r).toMatch(/background:\s*var\(--pv-encabezado\)/);
    expect(r).toMatch(/color:\s*var\(--pv-texto\)/);
    expect(r).toMatch(/border-bottom:\s*1px solid var\(--pv-borde\)/);
    expect(reglaDe(marco, '.pv-avatar')).toMatch(/color:\s*var\(--pv-primario-texto\)/);
    // La marca Visor reemplazó al logo PNG blanco: ya no hay ni su regla ni la variable de su fondo.
    expect(marco).not.toContain('.pv-encabezado-logo');
    expect(leer('app/estilos/tokens.css')).not.toContain('--pv-logo-fondo');
  });
  it('la franja: 56 px, y el título en la letra de títulos con «en Vivo» en cursiva 500', () => {
    const marco = leer('app/estilos/marco.css');
    expect(reglaDe(marco, '.pv-encabezado')).toMatch(/height:\s*56px/);
    expect(reglaDe(marco, '.pv-encabezado-titulo')).toMatch(/font-family:\s*var\(--pv-letra-titulo\)/);
    expect(reglaDe(marco, '.pv-encabezado-titulo em')).toMatch(/font-style:\s*italic/);
    expect(reglaDe(marco, '.pv-encabezado-titulo em')).toMatch(/font-weight:\s*500/);
  });
  it('acceso: dos columnas desde 900 px, una por debajo', () => {
    const marco = leer('app/estilos/marco.css');
    expect(reglaDe(marco, '.pv-acceso-marco')).toMatch(/display:\s*flex/);
    expect(reglaDe(marco, '.pv-acceso-panel')).toMatch(/width:\s*560px/);
    expect(marco).toMatch(/@media \(max-width: 899px\)\s*\{\s*\.pv-acceso-panel \{ display: none; \}/);
  });
  it('las vistas previas no siguen el modo: fondo fijo y color-scheme propio (si no, Chrome les pone fondo opaco)', () => {
    const marco = leer('app/estilos/editor-marco.css');
    expect(reglaDe(marco, '.pv-previa-marco')).toMatch(/background:\s*#0c3562/);
    expect(reglaDe(marco, '.pv-previa-marco')).toMatch(/color-scheme:\s*light/);
    expect(reglaDe(marco, '.pv-version-marco')).toMatch(/background:\s*#0c3562/);
    expect(reglaDe(marco, '.pv-version-marco')).toMatch(/color-scheme:\s*light/);
    expect(reglaDe(leer('app/estilos/editor-estilo.css'), '.pv-pantalla-miniatura')).toMatch(/color-scheme:\s*light/);
  });
});
