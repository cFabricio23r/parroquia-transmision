// «Para la vicaría»: cada parroquia con su identidad. Van las que ya la usan.
import { IMG } from '../../lib/sitio/contenido';
import { Isotipo } from './Marcas';

export function Vicaria() {
  return (
    <section id="vicaria" className="lp-wrap st-vicaria" aria-labelledby="st-vicaria-titulo">
      <div className="st-cabeza">
        <span className="placa">Para la vicaría</span>
        <h2 id="st-vicaria-titulo" className="sec-h" style={{ textWrap: 'wrap' }}>
          Cada parroquia con su identidad.
          <br />
          Una sola herramienta.
        </h2>
        <p className="lede">
          La vicaría invita a los coordinadores de las parroquias. Cada uno ve y edita solo la suya, y queda registrado quién cambió
          qué.
        </p>
      </div>
      <div className="col st-vicaria-lista">
        <span className="t-cap">Parroquias</span>
        <div className="par-row">
          <span className="lead">
            <Isotipo alto={26} />
          </span>
          <div style={{ minWidth: 0 }}>
            <b>Inmaculada Concepción de María</b>
            <span className="st-sub">Ciudad Arce, La Libertad</span>
          </div>
          <span className="chip chip-ok">Publicada</span>
        </div>
        <div className="par-row">
          <span className="lead">
            <img src={IMG('parroquia-vianney.png')} alt="" width={44} height={27} loading="lazy" />
          </span>
          <div style={{ minWidth: 0 }}>
            <b>San Juan María Vianney</b>
            <span className="st-sub">Ciudad Versailles, San Juan Opico, La Libertad</span>
          </div>
          <span className="chip chip-ok">Publicada</span>
        </div>
        <div className="par-row st-siguiente">
          <span className="lead" aria-hidden="true" />
          <div style={{ minWidth: 0 }}>
            <b>Tu parroquia puede ser la siguiente</b>
            <span className="st-sub">Con su nombre, sus colores, su patrono y su templo</span>
          </div>
          <span />
        </div>
      </div>
    </section>
  );
}
