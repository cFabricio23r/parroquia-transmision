export interface Dato {
  titulo: string;
  valor: string;
  nota?: string | null;
}

/** La fila de datos grandes de la lista y del detalle. */
export function Datos({ datos }: { datos: Dato[] }) {
  return (
    <dl className="pv-tarjeta rep-datos">
      {datos.map((d) => (
        <div key={d.titulo} className="rep-dato">
          <dt>{d.titulo}</dt>
          <dd className="rep-valor">{d.valor}</dd>
          {d.nota && <dd className="rep-nota">{d.nota}</dd>}
        </div>
      ))}
    </dl>
  );
}
