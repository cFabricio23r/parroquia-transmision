import type { ReactNode } from 'react';

/**
 * Grupo de campos de una sección (rediseño, tanda 3): una tarjeta con su título (h2), un texto de ayuda
 * opcional y, a la derecha de la cabeza, una acción opcional (por ejemplo «+ Agregar horario»).
 * La sección queda nombrada por su título.
 */
export function Grupo({
  id,
  titulo,
  texto,
  accion,
  className,
  children,
}: {
  /** El id del título: tiene que ser único en la página. */
  id: string;
  titulo: ReactNode;
  texto?: ReactNode;
  accion?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={['pv-grupo', className].filter(Boolean).join(' ')} aria-labelledby={id}>
      <div className="pv-grupo-cabeza">
        <div className="pv-grupo-encabezado">
          <h2 id={id} className="pv-grupo-titulo">
            {titulo}
          </h2>
          {texto && <p className="pv-grupo-texto">{texto}</p>}
        </div>
        {accion && <div className="pv-grupo-accion">{accion}</div>}
      </div>
      {children}
    </section>
  );
}
