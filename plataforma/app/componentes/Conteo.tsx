/**
 * El conteo al lado de un título («3 de 30»). A la vista va solo el número; `unidad` lo completa para
 * los lectores de pantalla («3 de 30 imágenes»), que lo leen sin el título de al lado.
 */
export function Conteo({ texto, unidad }: { texto: string; unidad?: string }) {
  return (
    <span className="pv-conteo">
      {texto}
      {unidad && <span className="pv-solo-lectores"> {unidad}</span>}
    </span>
  );
}
