// Marcas de la página de inicio: Visor, isotipo y crédito.
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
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
});
