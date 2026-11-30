import type { ReactNode } from 'react';
import { ACTUALIZADO, CONTACTO, PAGINAS_LEGALES } from '../../lib/legal';
import { MarcoSitio } from '../sitio/MarcoSitio';

/**
 * Marco de las páginas legales, con el aspecto del sitio público (el mismo encabezado y pie de la página
 * de inicio): título, fecha, contenido, contacto y enlaces a las otras dos.
 */
export function MarcoLegal({ ruta, titulo, children }: { ruta: string; titulo: string; children: ReactNode }) {
  return (
    <MarcoSitio>
      <main className="st-legal">
        <div className="st-legal-cabeza">
          <span className="placa">Legal</span>
          <h1 className="sec-h">{titulo}</h1>
          <p className="st-legal-fecha">Última actualización: {ACTUALIZADO}</p>
        </div>
        <div className="st-legal-texto">
          {children}
          <h2>Contacto</h2>
          <p>
            Para cualquier duda o pedido, envíanos un mensaje a <a href={CONTACTO.href}>{CONTACTO.texto}</a>.
          </p>
        </div>
        <nav aria-label="Otras páginas legales" className="st-legal-nav">
          {PAGINAS_LEGALES.filter((p) => p.ruta !== ruta).map((p) => (
            <a key={p.ruta} href={p.ruta}>
              {p.titulo}
            </a>
          ))}
        </nav>
      </main>
    </MarcoSitio>
  );
}
