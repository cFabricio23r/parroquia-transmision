// Marcas de la página de inicio: Visor, isotipo y crédito.
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import * as MarcasComunes from '../../app/componentes/Marcas';
import { Credito, Isotipo, MarcaPalabra, Visor } from '../../app/sitio/Marcas';

const html = (e: ReactElement) => renderToStaticMarkup(e);

describe('marcas del sitio', () => {
  it('el crédito se anuncia completo en sus tres tamaños', () => {
    for (const t of ['chico', 'medio', 'grande'] as const) {
      const h = html(<Credito tamano={t} />);
      expect(h, t).toContain('role="img"');
      expect(h, t).toContain('aria-label="Hecho por Comunicaciones Parroquia Ciudad Arce"');
      expect(h, t).toContain('Comunicaciones Parroquia Ciudad Arce');
    }
  });
  it('el Visor y el isotipo son decorativos', () => {
    expect(html(<Visor tamano={32} />)).toContain('aria-hidden="true"');
    expect(html(<Isotipo alto={32} />)).toContain('aria-hidden="true"');
  });
  it('dos isotipos en la misma página no comparten máscara', () => {
    const h = html(
      <>
        <Isotipo alto={20} />
        <Isotipo alto={40} tinta="#fff" />
      </>,
    );
    const ids = [...h.matchAll(/<mask id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
    for (const id of ids) expect(h).toContain(`url(#${id})`);
  });
  it('el isotipo sigue el modo salvo que se le dé una tinta', () => {
    expect(html(<Isotipo alto={20} />)).toContain('var(--st-iso-a)');
    expect(html(<Isotipo alto={20} tinta="#fff" />)).not.toContain('var(--st-iso-a)');
  });
  it('la marca dice Parroquia en Vivo', () => {
    expect(html(<MarcaPalabra />)).toContain('Parroquia <em>en Vivo</em>');
  });
  it('las marcas viven en app/componentes y la página de inicio las reexporta', () => {
    expect(MarcasComunes.Visor).toBe(Visor);
    expect(MarcasComunes.Isotipo).toBe(Isotipo);
    expect(MarcasComunes.Credito).toBe(Credito);
    expect(MarcasComunes.MarcaPalabra).toBe(MarcaPalabra);
  });
  it('sin `clase` las marcas salen igual que antes (la página de inicio no cambia)', () => {
    expect(html(<Credito tamano="chico" />)).toMatch(/^<span class="credito sm" /);
    expect(html(<Credito tamano="medio" />)).toMatch(/^<span class="credito" /);
    expect(html(<MarcaPalabra />)).toMatch(/^<span class="serif" /);
  });
  it('con `clase` suman la clase del editor (pv-), que trae sus propias reglas', () => {
    expect(html(<Credito tamano="chico" clase="pv-credito" />)).toMatch(/^<span class="credito sm pv-credito" /);
    expect(html(<Credito tamano="medio" clase="pv-credito" />)).toMatch(/^<span class="credito pv-credito" /);
  });
});
