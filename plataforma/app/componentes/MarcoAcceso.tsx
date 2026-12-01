import type { ReactNode } from 'react';
import { Encabezado, ID_CONTENIDO } from './Encabezado';
import { Credito, Visor } from './Marcas';

/** La foto del panel: la misma de la página de inicio (una misa transmitida con sus rótulos). */
const FOTO_PANEL = '/sitio/img/misa-evangelio-chica.jpg';

/**
 * Pantallas de acceso (A1–A5): encabezado sin usuario y dos columnas desde 900 px: a un lado la tarjeta
 * centrada y al otro el panel de marca (Visor, lema, una foto de ejemplo y el crédito). Por debajo de
 * 900 px queda una sola columna: la tarjeta y, al pie, el crédito.
 */
export function MarcoAcceso({ children }: { children: ReactNode }) {
  return (
    <>
      <Encabezado />
      <div className="pv-acceso-marco">
        <main id={ID_CONTENIDO} tabIndex={-1} className="pv-acceso">
          {children}
        </main>
        <aside className="pv-acceso-panel" aria-label="Parroquia en Vivo">
          <div className="pv-acceso-panel-cuerpo">
            <Visor tamano={44} />
            <p className="pv-acceso-lema">
              La misa de tu parroquia, <em>en vivo</em> desde un celular.
            </p>
            <figure className="pv-acceso-foto">
              <img
                src={FOTO_PANEL}
                alt="Una misa transmitida en vivo, con el rótulo del Evangelio sobre la imagen."
                width={704}
                height={396}
                decoding="async"
              />
              <figcaption>Ejemplo: así se ve una transmisión con los rótulos de la parroquia.</figcaption>
            </figure>
          </div>
          <Credito tamano="medio" clase="pv-credito" />
        </aside>
      </div>
    </>
  );
}
