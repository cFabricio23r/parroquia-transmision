// Rediseño del editor, tanda 3 (segunda mitad): las piezas nuevas que no cambian lo que el editor hace.
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CargandoSeccion from '../../app/editor/p/[slug]/loading';
import { NOTA_CUSTODIA } from '../../app/editor/p/[slug]/galeria/SeccionGaleria';
import { textoConteoTitulos } from '../../app/editor/p/[slug]/rotulos/ListaTitulosCamara';
import { textoConteoTipos } from '../../app/editor/p/[slug]/tipos/SeccionTipos';

const css = (archivo: string) => readFileSync(new URL(`../../app/${archivo}`, import.meta.url), 'utf8');

describe('conteos al lado del título', () => {
  it('títulos en cámara: «N de 12»', () => {
    expect(textoConteoTitulos(0)).toBe('0 de 12');
    expect(textoConteoTitulos(12)).toBe('12 de 12');
  });
  it('tipos: cuántos se ven en el panel', () => {
    expect(textoConteoTipos(9, 10)).toBe('9 de 10 en el panel');
  });
});

describe('la silueta mientras carga una sección', () => {
  const h = renderToStaticMarkup(<CargandoSeccion />);
  it('lo dice con texto para lectores de pantalla, en un role="status"', () => {
    expect(h).toContain('role="status"');
    expect(h).toContain('<span class="pv-solo-lectores">Cargando la sección…</span>');
  });
  it('las siluetas no se leen', () => {
    expect(h.match(/aria-hidden="true"/g)?.length).toBe(4);
  });
  it('solo se mueve si la persona no pidió menos movimiento', () => {
    const marco = css('estilos/editor-marco.css');
    expect(marco).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.pv-cargando-linea, \.pv-cargando-bloque \{ animation:/);
  });
});

describe('la nota de la custodia', () => {
  it('nombra a Comunicaciones Parroquia Ciudad Arce, no a «la Pastoral»', () => {
    expect(NOTA_CUSTODIA).toContain('Comunicaciones Parroquia Ciudad Arce');
    expect(NOTA_CUSTODIA).not.toContain('Pastoral');
    expect(NOTA_CUSTODIA).toContain('está siempre disponible, aunque no subas una propia.');
  });
});

describe('la semana: el estado no repite el punto', () => {
  it('«● Faltan N datos» ya trae su punto en el texto', () => {
    expect(css('editor/p/[slug]/semana/semana.css')).not.toMatch(/\.sem-estado::before/);
  });
});
