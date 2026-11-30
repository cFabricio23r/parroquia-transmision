// «Qué ofrece»: la app, el editor y las pantallas reales del producto.
import { GALERIA, IMG, OFRECE } from '../../lib/sitio/contenido';
import { Icono } from './Iconos';

export function QueOfrece() {
  return (
    <section id="que-ofrece" className="lp-wrap st-seccion" aria-labelledby="st-ofrece-titulo">
      <div className="st-ofrece-cabeza">
        <div className="st-cabeza">
          <span className="placa">Qué ofrece</span>
          <h2 id="st-ofrece-titulo" className="sec-h">
            Todo lo que se ve en la transmisión, preparado de antemano.
          </h2>
          <p className="lede">Lo que configuras una vez en el editor lo usan la app y OBS. El día de la misa solo queda transmitir.</p>
        </div>
        <div className="col st-ofrece-filas">
          {OFRECE.map((o) => (
            <div className="frow" key={o.titulo}>
              <Icono nombre={o.icono} tamano={22} grosor={1.5} />
              <div>
                <b>{o.titulo}</b>
                <p>{o.texto}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="st-galeria">
        {GALERIA.map((g) => (
          <figure key={g.img}>
            <div className="scr">
              <img src={IMG(g.img)} alt={g.alt} width={704} height={396} loading="lazy" />
            </div>
            <figcaption className="cap">
              <span className="t-cap">{g.etiqueta}</span>
              <span className="t">{g.titulo}</span>
              <span className="d">{g.texto}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
