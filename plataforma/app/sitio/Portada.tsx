// Portada de la página de inicio: qué es, por dónde se entra y cómo se ve una misa al aire.
import { IMG, RUTA_ENTRAR } from '../../lib/sitio/contenido';
import { Icono } from './Iconos';
import { Credito } from './Marcas';
import { Telefono } from './Telefono';

export function Portada() {
  return (
    <section className="lp-wrap st-portada">
      <div className="col">
        <h1 className="hero-h">
          La misa de tu parroquia, <em>en vivo</em> desde un celular.
        </h1>
        <p className="lede st-bajada">
          Una app para transmitir y un editor web para prepararlo todo: los rótulos con las lecturas y los nombres, las pantallas,
          los avisos y la imagen de tu parroquia. Sin computadora en la iglesia.
        </p>
        <p className="st-medios">Android · Facebook Live · también con OBS en la computadora</p>
        <div className="st-botones">
          <a className="btn btn-primary btn-lg" href={RUTA_ENTRAR}>
            Iniciar sesión <Icono nombre="flecha" />
          </a>
          <a className="btn btn-secondary btn-lg" href="#como-funciona">
            Ver cómo funciona
          </a>
        </div>
        <div className="st-portada-credito">
          <Credito tamano="medio" />
        </div>
      </div>
      <div className="st-portada-aire">
        <p className="st-ejemplo">
          <b>Ejemplo</b> Así se ve una transmisión. No es en directo.
        </p>
        <div className="hero-air">
          <div className="onair st-marco">
            <span className="vis-big" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <div className="aire">
              <img
                src={IMG('misa-evangelio.jpg')}
                srcSet={`${IMG('misa-evangelio-chica.jpg')} 704w, ${IMG('misa-evangelio.jpg')} 1408w`}
                sizes="(max-width: 900px) 100vw, 584px"
                alt="Ejemplo de una transmisión: la misa en cámara con el rótulo «Santo Evangelio, Marcos 13, 33-37» de la parroquia abajo a la izquierda"
                width={1408}
                height={792}
                fetchPriority="high"
              />
            </div>
          </div>
        </div>
        <div className="col st-pie-aire">
          <div className="fb-strip">
            <span className="st-fb">
              <Icono nombre="facebook" grosor={1.5} />
            </span>
            <b>Sale por Facebook Live</b>
          </div>
          <span>Inmaculada Concepción de María, Ciudad Arce · ejemplo</span>
        </div>
        <div className="col st-portada-celular">
          <Telefono variante="vivo" compacto />
          <span className="st-nota-celular">Ilustración: un voluntario toca el rótulo en el celular</span>
        </div>
      </div>
    </section>
  );
}
