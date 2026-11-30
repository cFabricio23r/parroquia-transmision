// Las transmisiones habituales de Ciudad Arce, como ejemplo. Sin fechas: vale cualquier semana.
import { HORARIO } from '../../lib/sitio/contenido';

export function Horario() {
  // Un grupo por día, en el orden en que aparecen.
  const dias = [...new Set(HORARIO.map((h) => h.dia))];
  return (
    <section className="st-franja" aria-labelledby="st-horario-titulo">
      <div className="lp-wrap st-horario">
        <div className="col st-horario-cabeza">
          <span className="placa">Ejemplo</span>
          <h2 id="st-horario-titulo">Así transmite Ciudad Arce</h2>
          <span className="st-horario-lugar">Templo parroquial</span>
        </div>
        <ul className="st-horario-dias">
          {dias.map((dia) => {
            const filas = HORARIO.filter((h) => h.dia === dia);
            return (
              <li key={dia} className="cell">
                <span className="rw">{dia}</span>
                <span className="rt">{filas[0].celebracion}</span>
                <span className="rs num">{filas.map((f) => f.hora).join(' · ')}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
