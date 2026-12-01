// El logo de cada parroquia en las listas (C1 y D1): el de la última versión publicada (Storage público)
// o, si todavía no publica, el del borrador (Storage privado, con URL firmada). Si no hay ninguno y sus
// pantallas salen del repositorio (vicaria/<slug>/), el de ahí. Nunca lanza: sin logo, o si el Storage
// falla, la lista dibuja la iglesia.
import type { SupabaseClient } from '@supabase/supabase-js';
import logosDelRepo from './generado/logos-del-repo.json';
import { SEGUNDOS_URL_FIRMADA } from './borrador';

export interface LogoParroquia {
  blanco: string | null;
  color: string | null;
}

export interface ParroquiaConLogos {
  id: string;
  slug: string;
  /** Si los logos son los de una versión publicada o los del borrador. */
  publicada: boolean;
  /** `config.logos`, tal como está en la base. */
  logos: unknown;
}

const RE_SRC = /^medios\/[A-Za-z0-9._-]+$/;

function srcDe(logos: unknown, cual: 'blanco' | 'color'): string | null {
  if (typeof logos !== 'object' || logos === null) return null;
  const imagen = (logos as Record<string, unknown>)[cual];
  if (typeof imagen !== 'object' || imagen === null) return null;
  const src = (imagen as Record<string, unknown>).src;
  return typeof src === 'string' && RE_SRC.test(src) ? src : null;
}

function logoDelRepo(slug: string): LogoParroquia {
  const logos = Object.hasOwn(logosDelRepo, slug) ? (logosDelRepo as Record<string, unknown>)[slug] : null;
  const url = (src: string | null) => (src ? `/${slug}/${src}` : null);
  return { blanco: url(srcDe(logos, 'blanco')), color: url(srcDe(logos, 'color')) };
}

const hayLogo = (l: LogoParroquia) => l.blanco !== null || l.color !== null;

export async function logosDeParroquias(cliente: SupabaseClient, lista: readonly ParroquiaConLogos[]): Promise<Record<string, LogoParroquia>> {
  const salida: Record<string, LogoParroquia> = {};
  for (const p of lista) {
    const logo = logoDelRepo(p.slug);
    if (hayLogo(logo)) salida[p.id] = logo;
  }
  try {
    const ruta = (p: ParroquiaConLogos, src: string) => `${p.id}/${src.slice('medios/'.length)}`;
    const firmar = new Set<string>();
    for (const p of lista) {
      if (p.publicada) continue;
      for (const cual of ['blanco', 'color'] as const) {
        const src = srcDe(p.logos, cual);
        if (src) firmar.add(ruta(p, src));
      }
    }
    const firmadas = new Map<string, string>();
    if (firmar.size) {
      const { data } = await cliente.storage.from('borradores').createSignedUrls([...firmar], SEGUNDOS_URL_FIRMADA);
      data?.forEach((f) => {
        if (f.path && f.signedUrl && !f.error) firmadas.set(f.path, f.signedUrl);
      });
    }
    const url = (p: ParroquiaConLogos, cual: 'blanco' | 'color'): string | null => {
      const src = srcDe(p.logos, cual);
      if (!src) return null;
      if (!p.publicada) return firmadas.get(ruta(p, src)) ?? null;
      return cliente.storage.from('publicado').getPublicUrl(`${p.slug}/${src}`).data.publicUrl;
    };
    for (const p of lista) {
      const logo = { blanco: url(p, 'blanco'), color: url(p, 'color') };
      if (hayLogo(logo)) salida[p.id] = logo;
    }
  } catch {
    console.error('[logos] no se pudieron leer los logos de las parroquias');
  }
  return salida;
}
