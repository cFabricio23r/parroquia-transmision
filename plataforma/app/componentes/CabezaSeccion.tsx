import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { Icono } from './Icono';

export interface Miga {
  texto: string;
  /** Sin href es la página actual. */
  href?: string;
}

/**
 * Cabeza de una página: la ruta (opcional), el título en la letra de títulos con su chip al lado, el texto y, a la
 * derecha, las acciones. En las páginas con vista previa ocupa todo el ancho; las dos columnas empiezan debajo.
 */
export function CabezaSeccion({
  titulo,
  texto,
  chip,
  acciones,
  migas,
  id,
  children,
}: {
  titulo: ReactNode;
  texto?: ReactNode;
  chip?: ReactNode;
  acciones?: ReactNode;
  migas?: Miga[];
  id?: string;
  children?: ReactNode;
}) {
  return (
    <div className="pv-seccion-cabeza">
      {migas && (
        <nav className="pv-migas" aria-label="Ruta">
          {migas.map((m, i) => (
            <Fragment key={m.texto}>
              {i > 0 && <Icono nombre="chevr" tamano={14} />}
              {m.href ? <Link href={m.href}>{m.texto}</Link> : <b aria-current="page">{m.texto}</b>}
            </Fragment>
          ))}
        </nav>
      )}
      <div className="pv-seccion-cabeza-fila">
        <div className="pv-seccion-cabeza-textos">
          <div className="pv-seccion-titulo-fila">
            <h1 id={id} className="pv-seccion-titulo" tabIndex={-1}>
              {titulo}
            </h1>
            {chip}
          </div>
          {texto && <p className="pv-seccion-texto">{texto}</p>}
        </div>
        {acciones && <div className="pv-seccion-cabeza-acciones">{acciones}</div>}
      </div>
      {children}
    </div>
  );
}
