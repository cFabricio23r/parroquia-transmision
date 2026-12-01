/**
 * El logo y el lugar de cada parroquia para «¿Desde qué parroquia vas a transmitir?»: salen de lo que la
 * parroquia tiene publicado (`<origen>/<slug>/config.json`). Nunca falla: sin internet, sin publicar o con
 * datos raros no hay emblema y la lista dibuja la iglesia.
 */
import { esRutaDeMedio, urlDePagina } from '../plataforma/direcciones';
import { leerJson, pedirConPlazo } from '../supabase/cliente';

export interface Emblema {
  lugar: string | null;
  /** URL del logo blanco (modo oscuro) y del de color (modo claro). */
  blanco: string | null;
  color: string | null;
}

export interface DepsEmblemas {
  origen: string;
  fetch: typeof fetch;
  plazoMs?: number;
}

const PLAZO_MS = 10_000;
const A_LA_VEZ = 4;
/** Lo ya leído, mientras la app esté abierta: volver a la lista no lo pide otra vez. */
const leidos = new Map<string, Emblema>();

export function olvidarEmblemas(): void {
  leidos.clear();
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function emblemaDe(texto: string, origen: string, slug: string): Emblema | null {
  const c = leerJson(texto);
  if (!esObjeto(c) || c.slug !== slug) return null;
  const logos = esObjeto(c.logos) ? c.logos : {};
  const url = (v: unknown): string | null =>
    esObjeto(v) && typeof v.src === 'string' && esRutaDeMedio(v.src) ? urlDePagina(origen, slug, v.src) : null;
  return {
    lugar: typeof c.lugar === 'string' && c.lugar.trim() !== '' ? c.lugar.trim() : null,
    blanco: url(logos.blanco),
    color: url(logos.color),
  };
}

/** Lee los que falten, de a pocos; `alLeer` avisa de cada uno (también de los que ya estaban). */
export async function leerEmblemas(slugs: readonly string[], d: DepsEmblemas, alLeer: (slug: string, e: Emblema) => void): Promise<void> {
  const cola = [...new Set(slugs)];
  const uno = async (): Promise<void> => {
    for (let slug = cola.shift(); slug !== undefined; slug = cola.shift()) {
      let e = leidos.get(slug) ?? null;
      if (!e) {
        try {
          const r = await pedirConPlazo(
            d.fetch,
            urlDePagina(d.origen, slug, 'config.json'),
            { method: 'GET', cache: 'no-store' },
            d.plazoMs ?? PLAZO_MS,
          );
          e = r?.estado === 200 ? emblemaDe(r.texto, d.origen, slug) : null;
        } catch {
          e = null;
        }
        if (e) leidos.set(slug, e);
      }
      if (e) alLeer(slug, e);
    }
  };
  await Promise.all(Array.from({ length: A_LA_VEZ }, uno));
}

/** El logo para el modo y si necesita un fondo propio para verse (cuando falta el de ese modo). */
export function logoPara(e: Emblema | null, tema: 'oscuro' | 'claro'): { uri: string; fondo: 'oscuro' | 'claro' | null } | null {
  if (!e) return null;
  const [propio, otro] = tema === 'oscuro' ? [e.blanco, e.color] : [e.color, e.blanco];
  if (propio) return { uri: propio, fondo: null };
  if (otro) return { uri: otro, fondo: tema === 'oscuro' ? 'claro' : 'oscuro' };
  return null;
}
