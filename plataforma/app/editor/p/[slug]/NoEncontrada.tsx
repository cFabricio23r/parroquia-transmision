import { Boton } from '../../../componentes/Boton';
import { ID_CONTENIDO, type UsuarioEncabezado } from '../../../componentes/Encabezado';
import { Icono } from '../../../componentes/Icono';
import { MarcoPagina } from '../../../componentes/MarcoPagina';
import { DireccionActual } from './DireccionActual';

/** Parroquia que no existe o que no es de quien entra (RLS no las distingue: no se filtra cuál es cuál). */
export function NoEncontrada({ usuario }: { usuario: UsuarioEncabezado }) {
  return (
    <MarcoPagina usuario={usuario}>
      <main id={ID_CONTENIDO} tabIndex={-1} className="pv-no-encontrada">
        <Icono nombre="search" tamano={36} grosor={1.5} />
        <h1>No encontramos esa parroquia</h1>
        <p>
          El link puede estar mal escrito, o la parroquia no está asignada a tu cuenta. Si crees que es un error, escribe al administrador de la
          vicaría.
        </p>
        <DireccionActual />
        <Boton href="/editor">
          <Icono nombre="arrowl" />
          Volver a mis parroquias
        </Boton>
      </main>
    </MarcoPagina>
  );
}
