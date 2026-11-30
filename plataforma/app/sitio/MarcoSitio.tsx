// Marco de las páginas públicas (inicio y legales): el encabezado y el pie del sitio.
// El modo guardado (claro u oscuro) lo pone antes de pintar el guion de app/layout.tsx, para todas las rutas.
import type { ReactNode } from 'react';
import { EncabezadoSitio } from './Encabezado';
import { Pie } from './Pie';

/** `enInicio`: los enlaces del encabezado apuntan a secciones de esta misma página; si no, a las de `/`. */
export function MarcoSitio({ enInicio = false, children }: { enInicio?: boolean; children: ReactNode }) {
  return (
    <div className="sitio">
      <EncabezadoSitio enInicio={enInicio} />
      {children}
      <Pie />
    </div>
  );
}
