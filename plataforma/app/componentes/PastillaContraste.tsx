import { formatearRazon, MIN_CONTRASTE } from '../../lib/contraste';

/** Entre este y el mínimo solo alcanza para letras grandes. */
const MIN_TITULOS = 3;

/**
 * Fila de contraste: la muestra «Aa», «Texto blanco sobre el principal», la razón («8.9 : 1») y el veredicto.
 * Bajo el mínimo: en rojo «No se lee» si impide publicar (Decisión 23 del plan 2); si solo avisa, en ámbar
 * «Solo para títulos» cuando llega a 3.
 */
export function PastillaContraste({
  etiqueta,
  razon,
  minimo = MIN_CONTRASTE,
  bloquea,
  muestra,
}: {
  etiqueta: string;
  razon: number;
  minimo?: number;
  bloquea: boolean;
  /** Los colores de la muestra «Aa». */
  muestra?: { texto: string; fondo: string };
}) {
  const [clase, veredicto] =
    razon >= minimo
      ? ['pv-chip pv-chip--verde', 'Se lee bien']
      : !bloquea && razon >= MIN_TITULOS
        ? ['pv-chip pv-chip--ambar', 'Solo para títulos']
        : ['pv-chip pv-chip--bloquea', 'No se lee'];
  return (
    <div className="pv-contraste">
      {muestra && (
        <span className="pv-contraste-muestra" style={{ color: muestra.texto, background: muestra.fondo }} aria-hidden="true">
          Aa
        </span>
      )}
      <span className="pv-contraste-texto">{etiqueta}</span>
      <span className="pv-contraste-razon">{formatearRazon(razon).replace(',', '.').replace(':', ' : ')}</span>
      <span className={clase}>{veredicto}</span>
    </div>
  );
}
