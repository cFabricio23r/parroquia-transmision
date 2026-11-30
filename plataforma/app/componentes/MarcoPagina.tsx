import type { ReactNode } from 'react';
import { Encabezado, type UsuarioEncabezado } from './Encabezado';
import { Credito } from './Marcas';

/**
 * Páginas con sesión fuera del editor (C1, C2): encabezado con usuario; cada página pone su <main>.
 * Al pie, el crédito con el isotipo.
 */
export function MarcoPagina({ usuario, children }: { usuario: UsuarioEncabezado; children: ReactNode }) {
  return (
    <div className="pv-pagina">
      <Encabezado usuario={usuario} enlaceInicio />
      {children}
      <footer className="pv-pie-pagina">
        <Credito tamano="medio" clase="pv-credito" />
      </footer>
    </div>
  );
}
