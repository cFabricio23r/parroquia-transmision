import type { ReactNode } from 'react';
import { Icono } from './Icono';

/**
 * Caja ámbar «Revisar» (spec, sección 8): lo que se puede publicar pero conviene mirar. Cada
 * problema con su título y qué hacer. Sin problemas no se dibuja.
 */
export function CajaRevisar({
  problemas,
  etiqueta = 'Para revisar',
}: {
  /** `enLinea`: el detalle sigue al título en la misma línea («Revisa: …»). */
  problemas: { titulo: ReactNode; detalle?: ReactNode; enLinea?: boolean }[];
  etiqueta?: string;
}) {
  if (!problemas.length) return null;
  return (
    <section className="pv-caja pv-caja--aviso pv-revisar" aria-label={etiqueta}>
      <Icono nombre="alert" />
      <ul className="pv-revisar-lista">
        {problemas.map((p, i) => (
          <li key={i} className={p.enLinea ? 'pv-revisar-linea' : undefined}>
            <strong className="pv-revisar-titulo">{p.titulo}</strong>
            {p.enLinea && ' '}
            {p.detalle && <span className="pv-revisar-detalle">{p.detalle}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
