// Rediseño del editor, tanda 4: lo que pidieron la revisión de código y el QA (2026-11-30).
// Zonas de toque de 44 px en el celular, el estado del guardado a la vista, los conteos con su unidad
// para lectores de pantalla, el enlace «Saltar al contenido» y limpieza de reglas sueltas.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Conteo } from '../../app/componentes/Conteo';
import { Encabezado, ID_CONTENIDO } from '../../app/componentes/Encabezado';
import { Grupo } from '../../app/componentes/Grupo';
import { MarcoAcceso } from '../../app/componentes/MarcoAcceso';
import { NOTA_MENU } from '../../app/editor/p/[slug]/MarcoEditor';
import { TEXTO_APP } from '../../app/editor/p/[slug]/app-y-transmision/SeccionAppTransmision';
import { GrupoTitulos } from '../../app/editor/p/[slug]/titulos/SeccionTitulos';

const html = (e: ReactElement) => renderToStaticMarkup(e);
const raizApp = fileURLToPath(new URL('../../app/', import.meta.url));
const leer = (archivo: string) => readFileSync(join(raizApp, archivo), 'utf8');
const nada = () => {};

/** Todos los .tsx de una carpeta de app/, con su ruta relativa. */
function tsxDe(carpeta: string): string[] {
  const lista: string[] = [];
  const recorrer = (c: string) => {
    for (const n of readdirSync(join(raizApp, c))) {
      const ruta = `${c}/${n}`;
      if (statSync(join(raizApp, ruta)).isDirectory()) recorrer(ruta);
      else if (n.endsWith('.tsx')) lista.push(ruta);
    }
  };
  recorrer(carpeta);
  return lista;
}

/** El cuerpo de la primera regla `@media (max-width: <ancho>px)` que contiene `selector`. */
function enMedia(css: string, ancho: number, selector: string): string {
  const partes = css.split(`@media (max-width: ${ancho}px) {`).slice(1);
  for (const p of partes) {
    // El bloque termina en la primera llave de cierre al principio de línea.
    const bloque = p.slice(0, p.indexOf('\n}'));
    if (bloque.includes(selector)) return bloque;
  }
  return '';
}

describe('C · conteos con su unidad para lectores de pantalla', () => {
  it('Conteo: el número a la vista y la unidad solo para lectores', () => {
    expect(html(<Conteo texto="1 de 30" unidad="imágenes" />)).toBe(
      '<span class="pv-conteo">1 de 30<span class="pv-solo-lectores"> imágenes</span></span>',
    );
  });
  it('Galería, Avisos y Títulos en cámara dicen qué cuentan', () => {
    expect(leer('editor/p/[slug]/galeria/SeccionGaleria.tsx')).toMatch(/<Conteo texto=\{textoConteoGaleria\(imagenes\.length\)\} unidad="imágenes" \/>/);
    expect(leer('editor/p/[slug]/avisos/SeccionAvisos.tsx')).toMatch(/<Conteo texto=\{textoConteoAvisos\(lista\.length\)\} unidad="avisos" \/>/);
    const h = html(<GrupoTitulos titulos={['1ª Semana de Adviento']} onCambiar={nada} />);
    expect(h).toContain('<span class="pv-conteo">1 de 12<span class="pv-solo-lectores"> títulos</span></span>');
  });
  it('Títulos en cámara: el conteo va al lado del h2, no adentro (el título se llama solo «Títulos»)', () => {
    const h = html(<GrupoTitulos titulos={['a', 'b']} onCambiar={nada} />);
    expect(h).toMatch(/<h2 id="pv-titulos-camara-titulo" class="pv-grupo-titulo">Títulos<\/h2><span class="pv-conteo">2 de 12/);
  });
  it('Grupo: `junto` se dibuja como hermano del título, en la misma fila', () => {
    const h = html(
      <Grupo id="g" titulo="Título" junto={<b>3</b>}>
        x
      </Grupo>,
    );
    expect(h).toContain('<div class="pv-seccion-titulo-fila"><h2 id="g" class="pv-grupo-titulo">Título</h2><b>3</b></div>');
    // Sin `junto` el marcado es el de siempre.
    expect(html(<Grupo id="g" titulo="Título">x</Grupo>)).not.toContain('pv-seccion-titulo-fila');
  });
});

describe('D · «Saltar al contenido»', () => {
  it('es lo primero que recibe el foco en la barra, con o sin usuario', () => {
    for (const h of [html(<Encabezado />), html(<Encabezado usuario={{ etiqueta: 'Ana · Coordinador', inicial: 'A' }} enlaceInicio variante="editor" />)]) {
      expect(h).toMatch(
        new RegExp(`^<header class="pv-encabezado[^"]*"><a href="#${ID_CONTENIDO}" class="pv-saltar pv-solo-lectores pv-solo-lectores--foco">Saltar al contenido</a>`),
      );
    }
  });
  it('las pantallas de acceso: el <main> es el destino y puede recibir el foco', () => {
    expect(html(<MarcoAcceso>hola</MarcoAcceso>)).toContain(`<main id="${ID_CONTENIDO}" tabindex="-1" class="pv-acceso">hola</main>`);
  });
  it('todo <main> del editor y de sus páginas sueltas lleva el id y tabIndex -1', () => {
    const archivos = [...tsxDe('editor'), ...tsxDe('componentes')];
    // Sin los renglones de comentario, que también nombran al <main>.
    const sinComentarios = (t: string) => t.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
    const mains = archivos.flatMap((a) => [...sinComentarios(leer(a)).matchAll(/<main\b[^>]*>/g)].map((m) => ({ a, etiqueta: m[0].replace(/\s+/g, ' ') })));
    expect(mains.length).toBeGreaterThan(8);
    for (const { a, etiqueta } of mains) {
      expect(etiqueta, a).toContain('id={ID_CONTENIDO}');
      expect(etiqueta, a).toContain('tabIndex={-1}');
    }
  });
  it('enfocado se ve: fijo arriba a la izquierda, sin mover la barra', () => {
    const base = leer('estilos/base.css');
    expect(base).toMatch(/\.pv-saltar\.pv-solo-lectores--foco:focus \{[^}]*position: fixed;/);
    expect(base).toMatch(/main\[tabindex='-1'\]:focus \{ outline: none; \}/);
  });
});

describe('E · la nota del menú no contradice a App y transmisión', () => {
  it('dice que se guarda al tocar Guardar', () => {
    expect(NOTA_MENU).toBe('Todo queda como borrador hasta que publicas.');
    expect(TEXTO_APP).toContain('Se guarda al tocar Guardar');
  });
});

describe('G · el nombre de la cuenta', () => {
  it('el enlace lleva `title` con el nombre (entre 901 y 1240 px solo se ve el avatar) y conserva su aria-label', () => {
    const h = html(<Encabezado variante="editor" usuario={{ etiqueta: 'María López · Coordinador', inicial: 'M' }} />);
    expect(h).toMatch(/<a[^>]*class="pv-usuario pv-usuario--editor"[^>]*aria-label="Mi cuenta: María López · Coordinador"[^>]*title="María López · Coordinador"/);
  });
  it('solo se dibuja el avatar; el nombre no se escribe en la barra', () => {
    expect(html(<Encabezado variante="editor" usuario={{ etiqueta: 'María López · Coordinador', inicial: 'M' }} />)).not.toContain('>María López');
  });
});

describe('A · zonas de toque de 44 px en el celular', () => {
  const componentes = leer('estilos/componentes.css');
  const marco = leer('estilos/marco.css');
  const editor = leer('estilos/editor-marco.css');
  it('los ítems del menú en la tira horizontal', () => {
    expect(enMedia(editor, 760, '.pv-editor-cuerpo .pv-menu-item')).toMatch(/\.pv-editor-cuerpo \.pv-menu-item \{ flex-shrink: 0; min-height: 44px; \}/);
  });
  it('el botón de solo ícono, los botones compactos y el desplegable de color', () => {
    expect(enMedia(marco, 720, '.pv-boton-icono')).toMatch(/\.pv-boton-icono \{ width: 44px; \}/);
    expect(enMedia(componentes, 720, '.pv-boton--compacto')).toMatch(/\.pv-boton--compacto \{ min-height: 44px; \}/);
    expect(enMedia(leer('estilos/fiel-pantallas.css'), 720, '.pv-color-select')).toMatch(/\.pv-color-select,\s*\.pv-color-input \{ min-height: 44px; \}/);
  });
  it('«Olvidé mi contraseña»: 44 px de alto sin mover lo de alrededor', () => {
    expect(marco).toMatch(/\.pv-acceso-clave > \.pv-enlace \{ display: inline-flex; align-items: center; min-height: 44px; \}/);
  });
});

describe('B · el estado del guardado se ve en el celular', () => {
  it('ya no se esconde por debajo de 760 px', () => {
    expect(leer('estilos/editor-marco.css')).not.toMatch(/\.pv-guardado \{ display: none; \}/);
  });
});

describe('H · Semana: lo saltado se lee', () => {
  it('sin opacidad (bajaba el contraste a 3,6:1); lo tachado sigue diciendo «saltada»', () => {
    const semana = leer('estilos/fiel-semana.css');
    expect(semana).not.toMatch(/\.sem-tx--saltada[^{]*\{[^}]*opacity/);
    expect(semana).toMatch(/\.sem-tx--saltada \.sem-tx-titulo \{ text-decoration: line-through;/);
  });
});

describe('I · títulos de grupo del menú y el nombre de la app', () => {
  it('los títulos de grupo van en 11 px (tablero W-resumen), el mínimo del diseño', () => {
    expect(leer('estilos/marco.css')).toMatch(/\.pv-menu-grupo \{ font-size: 11px;/);
  });
  it('«Parroquia en Vivo», con mayúscula, en la entrada de App y transmisión', () => {
    expect(TEXTO_APP).toContain('la app Parroquia en Vivo');
  });
});

describe('J · limpieza', () => {
  const editor = leer('estilos/editor-marco.css');
  const todoElCss = ['base', 'componentes', 'marco', 'editor-marco', 'editor-estilo', 'facebook', 'publicar', 'admin'].map((n) => leer(`estilos/${n}.css`)).join('\n');
  it('«Video y pantalla final» se acomoda por clase, no por su aria-label', () => {
    expect(leer('estilos/facebook.css')).not.toContain('aria-label=');
    expect(leer('estilos/fiel-semana.css')).not.toContain('aria-label=');
    expect(leer('editor/p/[slug]/app-y-transmision/SeccionAppTransmision.tsx')).toContain('<Grupo id="apt-video" titulo="Video y pantalla final">');
  });
  it('sin reglas muertas ni repetidas', () => {
    expect(editor).not.toContain('.pv-fila-titulo');
    expect(editor.match(/\.pv-editor-main--avisos > \.pv-aviso-guardado/g)?.length).toBe(1);
  });
  it('las clases que se usan tienen regla: pv-menu-nota y pv-fila-campos--3', () => {
    expect(todoElCss).toMatch(/\.pv-menu-nota \{/);
    expect(todoElCss).toMatch(/\.pv-fila-campos--3 \{/);
  });
  it('Semana: el día de hoy lo dice también con texto para lectores', () => {
    const semana = leer('editor/p/[slug]/semana/SeccionSemana.tsx');
    expect(semana).toContain("aria-current={f === hoy ? 'date' : undefined}");
    expect(semana).toContain('{f === hoy && <span className="pv-solo-lectores"> (hoy)</span>}');
  });
});
