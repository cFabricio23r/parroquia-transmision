// Lo único que el reporte toma del estado del panel. Los textos de los rótulos (nombres de personas) no pasan.
import { SEMANA, type TipoCampos } from '../semana/nucleo';

export interface PanelVisto {
  tipo: string;
  tipoNombre: string;
  /** El id, solo para comparar: no llega al reporte. */
  rotulo: string | null;
  rotuloNombre: string | null;
  /** 0: hasta que lo quiten. */
  rotuloHasta: number;
  titulo: string | null;
  totalRotulos: number | null;
}

/** Sin partir un emoji: la base no acepta la mitad de uno. */
export function recortar(s: string, max: number): string {
  const r = s.slice(0, max);
  return /[\uD800-\uDBFF]$/.test(r) ? r.slice(0, -1) : r;
}

/** Un tipo que la app no conoce (o todavía no llegó el panel). */
export const SIN_TIPO = { tipo: 'otra', tipoNombre: 'Transmisión' } as const;

export function leerPanelVisto(json: string, tipos: TipoCampos[]): PanelVisto | null {
  let e: unknown;
  try {
    e = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof e !== 'object' || e === null) return null;
  const s = e as Record<string, unknown>;
  if (typeof s.tipo !== 'string') return null;
  const tipo = SEMANA.tipoDeClave(tipos, s.tipo);
  const rotulo = typeof s.rotulo === 'string' && s.rotulo !== '' && s.rotulo !== 'ninguno' ? s.rotulo : null;
  const titulo = typeof s.barraTexto === 'string' ? s.barraTexto.trim() : '';
  return {
    ...(tipo ? { tipo: recortar(tipo.clave, 40), tipoNombre: recortar(tipo.nombre.trim(), 120) || SIN_TIPO.tipoNombre } : SIN_TIPO),
    rotulo,
    rotuloNombre: rotulo === null ? null : (tipo?.rotulos.find((u) => u.id === rotulo)?.nombre ?? null),
    rotuloHasta: typeof s.rotuloHasta === 'number' && Number.isFinite(s.rotuloHasta) && s.rotuloHasta > 0 ? s.rotuloHasta : 0,
    titulo: titulo === '' ? null : titulo,
    totalRotulos: tipo ? tipo.rotulos.length : null,
  };
}
