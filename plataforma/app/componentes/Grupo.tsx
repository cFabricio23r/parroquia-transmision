import type { ReactNode } from 'react';

/**
 * Grupo de campos de una sección (rediseño, tanda 3): una tarjeta con su título (h2), un texto de ayuda
 * opcional y, a la derecha de la cabeza, una acción opcional (por ejemplo «+ Agregar horario»).
 * La sección queda nombrada por su título.
 */
export function Grupo({
  id,
  titulo,
  junto,
  texto,
  accion,
  className,
  children,
}: {
  /** El id del título: tiene que ser único en la página. */
  id: string;
  titulo: ReactNode;
  /** Algo al lado del título y fuera de él (un conteo): así el nombre de la sección es solo el título. */
  junto?: ReactNode;
  texto?: ReactNode;
  accion?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const encabezado = (
    <h2 id={id} className="pv-grupo-titulo">
      {titulo}
    </h2>
  );
  return (
    <section className={['pv-grupo', className].filter(Boolean).join(' ')} aria-labelledby={id}>
      <div className="pv-grupo-cabeza">
        <div className="pv-grupo-encabezado">
          {junto ? (
            <div className="pv-seccion-titulo-fila">
              {encabezado}
              {junto}
            </div>
          ) : (
            encabezado
          )}
          {texto && <p className="pv-grupo-texto">{texto}</p>}
        </div>
        {accion && <div className="pv-grupo-accion">{accion}</div>}
      </div>
      {children}
    </section>
  );
}
