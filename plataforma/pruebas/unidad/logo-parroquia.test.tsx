import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { EmblemaParroquia } from '../../app/componentes/EmblemaParroquia';
import { logosDeParroquias } from '../../lib/logo-parroquia';

const firmar = vi.fn(async (rutas: string[]) => ({
  data: rutas.map((path) => ({ path, signedUrl: path.includes('roto') ? '' : `https://s/firmada/${path}`, error: null })),
}));
const cliente = {
  storage: {
    from: (balde: string) => ({
      createSignedUrls: firmar,
      getPublicUrl: (r: string) => ({ data: { publicUrl: `https://s/${balde}/${r}` } }),
    }),
  },
} as unknown as SupabaseClient;
const img = (src: string) => ({ src, alt: 'x' });

describe('logosDeParroquias', () => {
  it('publicada: URL pública; borrador: firmada, en una sola llamada', async () => {
    const r = await logosDeParroquias(cliente, [
      { id: 'a', slug: 'sa', publicada: true, logos: { blanco: img('medios/b.png'), color: img('medios/c.png') } },
      { id: 'b', slug: 'sb', publicada: false, logos: { blanco: img('medios/x.svg') } },
      { id: 'c', slug: 'sc', publicada: false, logos: { blanco: img('medios/y.png') } },
    ]);
    expect(r).toEqual({
      a: { blanco: 'https://s/publicado/sa/medios/b.png', color: 'https://s/publicado/sa/medios/c.png' },
      b: { blanco: 'https://s/firmada/b/x.svg', color: null },
      c: { blanco: 'https://s/firmada/c/y.png', color: null },
    });
    expect(firmar).toHaveBeenCalledTimes(1);
  });

  it('sin logos, con datos raros, con rutas fuera de medios o sin firma: no hay logo', async () => {
    const malos = [null, 'x', [], {}, { blanco: 'x' }, { blanco: img('medios/../z.png') }, { blanco: img('https://otro/z.png') }, { blanco: { src: 3 } }];
    expect(await logosDeParroquias(cliente, malos.map((logos, i) => ({ id: String(i), slug: 's', publicada: true, logos })))).toEqual({});
    expect(await logosDeParroquias(cliente, [{ id: 'a', slug: 's', publicada: false, logos: { blanco: img('medios/roto.png') } }])).toEqual({});
  });

  it('si no hay otro y sus pantallas salen del repositorio, el de ahí; el publicado gana', async () => {
    const sin = { id: 'a', slug: 'ciudad-arce', publicada: false, logos: null };
    expect(await logosDeParroquias(cliente, [sin])).toEqual({
      a: { blanco: '/ciudad-arce/medios/logo-blanco.png', color: '/ciudad-arce/medios/logo-color.png' },
    });
    const r = await logosDeParroquias(cliente, [{ ...sin, publicada: true, logos: { blanco: img('medios/b.png') } }]);
    expect(r.a).toEqual({ blanco: 'https://s/publicado/ciudad-arce/medios/b.png', color: null });
  });

  it('si el Storage falla, ninguna (no lanza)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const roto = {
      storage: {
        from: () => {
          throw new Error('sin red');
        },
      },
    } as unknown as SupabaseClient;
    expect(await logosDeParroquias(roto, [{ id: 'a', slug: 's', publicada: true, logos: { blanco: img('medios/b.png') } }])).toEqual({});
  });
});

describe('EmblemaParroquia', () => {
  it('con los dos logos, uno por modo y sin texto alternativo (el nombre va al lado)', () => {
    const h = renderToStaticMarkup(<EmblemaParroquia logo={{ blanco: '/b.png', color: '/c.png' }} tamano={22} />);
    expect(h).toMatch(/<img src="\/b.png" alt="" class="pv-logo-oscuro"/);
    expect(h).toMatch(/<img src="\/c.png" alt="" class="pv-logo-claro"/);
  });

  it('con uno solo se ve en los dos modos', () => {
    expect(renderToStaticMarkup(<EmblemaParroquia logo={{ blanco: '/b.png', color: null }} tamano={22} />)).toContain('pv-logo-solo-blanco');
    expect(renderToStaticMarkup(<EmblemaParroquia logo={{ blanco: null, color: '/c.png' }} tamano={22} />)).toContain('pv-logo-solo-color');
  });

  it('sin logo, la iglesia', () => {
    const h = renderToStaticMarkup(<EmblemaParroquia logo={null} tamano={22} />);
    expect(h).toContain('<svg');
    expect(h).not.toContain('<img');
  });
});
