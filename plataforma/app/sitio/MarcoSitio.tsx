// Marco de las páginas públicas (inicio y legales): el modo guardado, el encabezado y el pie del sitio.
import type { ReactNode } from 'react';
import { GUION_TEMA } from '../../lib/sitio/tema';
import { EncabezadoSitio } from './Encabezado';
import { Pie } from './Pie';

/** `enInicio`: los enlaces del encabezado apuntan a secciones de esta misma página; si no, a las de `/`. */
export function MarcoSitio({ enInicio = false, children }: { enInicio?: boolean; children: ReactNode }) {
  return (
    <div className="sitio">
      {/* Antes de pintar: pone el modo guardado para que la página no parpadee. */}
      <script dangerouslySetInnerHTML={{ __html: GUION_TEMA }} />
      <EncabezadoSitio enInicio={enInicio} />
      {children}
      <Pie />
    </div>
  );
}
