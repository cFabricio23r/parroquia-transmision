// La regla del ajuste que manda: el del celular, el de la parroquia o el valor de la app.
// Funciones puras: no mutan lo que reciben y nunca escriben la clave en ningún lado.
import { Ajustes, AJUSTES_INICIALES, Calidad, EstiloFinal, limpiarClave, Microfono } from './ajustes';

export type Origen = 'parroquia' | 'celular' | 'app';
export type CampoAjuste = 'servidor' | 'clave' | 'calidad' | 'estiloFinal' | 'microfono';
export type CampoCelular = 'servidor' | 'clave' | 'calidad';
export interface AjustesDeParroquia {
  servidor: string | null;
  calidad: Calidad;
  estiloFinal: EstiloFinal;
  actualizadoEn: string;
}
export interface ClaveDeParroquia {
  clave: string;
  guardadaEn: string;
}

/** La transición entre escenas elegida en este celular. Sin elegir, la de la parroquia. */
export const TIPOS_TRANSICION = ['isotipo', 'patrono', 'fundido', 'corte'] as const;
export type TipoTransicion = (typeof TIPOS_TRANSICION)[number];
export const DURACIONES_TRANSICION = [1, 2, 3, 4, 5] as const;
export type DuracionTransicion = (typeof DURACIONES_TRANSICION)[number];
export interface Transicion {
  tipo: TipoTransicion;
  /** Segundos; en `corte` no se usa. */
  duracion: DuracionTransicion;
}
export function transicionValida(x: unknown): Transicion | null {
  if (typeof x !== 'object' || x === null) return null;
  const { tipo, duracion } = x as { tipo?: unknown; duracion?: unknown };
  const t = TIPOS_TRANSICION.find((v) => v === tipo);
  if (!t) return null;
  return { tipo: t, duracion: DURACIONES_TRANSICION.find((d) => d === duracion) ?? 2 };
}

export interface AjustesCelular {
  servidor?: string;
  clave?: string;
  calidad?: Calidad;
  claveParroquiaVista?: string | null;
  transicion?: Transicion;
  /** false: este celular no sale a YouTube. Sin valor: sale si la parroquia tiene clave. */
  youtube?: boolean;
}
export interface AjustesEfectivos {
  ajustes: Ajustes;
  origen: Record<CampoAjuste, Origen>;
  /** La parroquia también tiene un valor para ese campo (para «Volver a la de la parroquia»). */
  deParroquia: Record<CampoCelular, boolean>;
  claveNueva: boolean;
  /** Sin ella, la transición de la parroquia. */
  transicion?: Transicion;
}

/** El de Facebook Live, igual para todas las páginas: con la clave sola alcanza para transmitir. */
export const SERVIDOR_FACEBOOK = 'rtmps://live-api-s.facebook.com:443/rtmp/';

export const TEXTOS_AJUSTES = {
  cabecera: 'Algunos vienen de la parroquia',
  volver: 'Volver a la de la parroquia',
  claveNueva: 'La parroquia cambió su clave.',
  usarParroquia: 'Usar la de la parroquia',
  seguirCelular: 'Seguir con la de este celular',
  claveNuevaCorta: 'La parroquia cambió su clave',
  placeholderClave: 'Guardada por la parroquia',
} as const;

export function resolverAjustes(
  p: AjustesDeParroquia | null,
  k: ClaveDeParroquia | null,
  c: AjustesCelular,
  microfono: Microfono,
): AjustesEfectivos {
  const servidorP = p && p.servidor ? p.servidor : null;
  const servidor = c.servidor ? c.servidor : servidorP ?? SERVIDOR_FACEBOOK;
  // Una clave de la parroquia que este celular no había visto manda sobre la pegada aquí, que puede estar vencida.
  // La del celular no se borra: «Seguir con la de este celular» la vuelve a poner.
  const claveNueva = Boolean(c.clave) && k !== null && k.guardadaEn !== c.claveParroquiaVista;
  const claveCelular = claveNueva ? undefined : c.clave;
  const clave = claveCelular ? claveCelular : k ? k.clave : AJUSTES_INICIALES.clave;
  const calidad = c.calidad ? c.calidad : p ? p.calidad : AJUSTES_INICIALES.calidad;
  const estiloFinal = p ? p.estiloFinal : AJUSTES_INICIALES.estiloFinal;
  return {
    ajustes: { servidor, clave, calidad, microfono, estiloFinal },
    origen: {
      servidor: c.servidor ? 'celular' : servidorP ? 'parroquia' : 'app',
      clave: claveCelular ? 'celular' : k ? 'parroquia' : 'app',
      calidad: c.calidad ? 'celular' : p ? 'parroquia' : 'app',
      estiloFinal: p ? 'parroquia' : 'app',
      microfono: 'celular',
    },
    deParroquia: { servidor: servidorP !== null, clave: k !== null, calidad: p !== null },
    claveNueva,
    ...(c.transicion ? { transicion: c.transicion } : {}),
  };
}

function sin(c: AjustesCelular, ...campos: (keyof AjustesCelular)[]): AjustesCelular {
  const r = { ...c };
  for (const x of campos) delete r[x];
  return r;
}

export function aplicarCambioCelular(
  c: AjustesCelular,
  p: AjustesDeParroquia | null,
  k: ClaveDeParroquia | null,
  campo: CampoCelular,
  valor: string,
): AjustesCelular {
  if (campo === 'clave') {
    const v = limpiarClave(valor);
    if (v === '' || (k && v === k.clave)) return sin(c, 'clave', 'claveParroquiaVista');
    return { ...c, clave: v, claveParroquiaVista: k ? k.guardadaEn : null };
  }
  if (campo === 'servidor') {
    const v = valor.trim();
    if (v === '' || v === (p?.servidor || SERVIDOR_FACEBOOK)) return sin(c, 'servidor');
    return { ...c, servidor: v };
  }
  if (valor !== '720p' && valor !== '1080p') return { ...c };
  if (p && valor === p.calidad) return sin(c, 'calidad');
  return { ...c, calidad: valor };
}

export function volverALaParroquia(c: AjustesCelular, campo: CampoCelular): AjustesCelular {
  return campo === 'clave' ? sin(c, 'clave', 'claveParroquiaVista') : sin(c, campo);
}

/** null: vuelve la de la parroquia. */
export function elegirTransicion(c: AjustesCelular, t: Transicion | null): AjustesCelular {
  const v = transicionValida(t);
  return v ? { ...c, transicion: v } : sin(c, 'transicion');
}

export function seguirConLaDelCelular(c: AjustesCelular, k: ClaveDeParroquia | null): AjustesCelular {
  return { ...c, claveParroquiaVista: k ? k.guardadaEn : null };
}

export function textoOrigen(campo: CampoAjuste, origen: Origen, deParroquia: boolean): { texto: string; volver: boolean } {
  if (campo === 'microfono') return { texto: 'Solo en este celular', volver: false };
  if (origen === 'parroquia') return { texto: 'Viene de la parroquia', volver: false };
  if (origen === 'celular') {
    return deParroquia
      ? { texto: 'Cambiado en este celular', volver: true }
      : { texto: 'Solo en este celular', volver: false };
  }
  if (campo === 'clave') {
    return { texto: 'La parroquia no tiene clave guardada. Pégala aquí: queda solo en este celular.', volver: false };
  }
  if (campo === 'estiloFinal') return { texto: 'La parroquia no la eligió todavía: se usa Azul.', volver: false };
  if (campo === 'servidor') return { texto: 'La parroquia no lo puso todavía: se usa el de Facebook.', volver: false };
  return { texto: 'La parroquia no lo puso todavía', volver: false };
}
