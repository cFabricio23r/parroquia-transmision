// Encabezado de la página de inicio: marca, crédito, secciones, modo y entrada al editor.
import { NAVEGACION, RUTA_ENTRAR } from '../../lib/sitio/contenido';
import { BotonTema } from './BotonTema';
import { Credito, MarcaPalabra, Visor } from './Marcas';

/** `enInicio`: los enlaces van a secciones de esta misma página; en las demás páginas, a las de `/`. */
export function EncabezadoSitio({ enInicio = false }: { enInicio?: boolean }) {
  return (
    <header className="lp-nav">
      <div className="lp-wrap st-nav">
        <a href="/" className="row st-marca" aria-label="Parroquia en Vivo, inicio">
          <Visor tamano={34} />
          <MarcaPalabra />
        </a>
        <span className="sep st-solo-ancho" aria-hidden="true" />
        <span className="st-solo-ancho">
          <Credito tamano="chico" />
        </span>
        <nav className="links st-solo-ancho" aria-label="Secciones">
          {NAVEGACION.map((n) => (
            <a key={n.href} href={(enInicio ? '' : '/') + n.href}>
              {n.texto}
            </a>
          ))}
        </nav>
        <div className="row st-acciones">
          <BotonTema />
          <a className="btn btn-primary st-entrar" href={RUTA_ENTRAR}>
            {/* En celulares angostos no cabe el texto completo: se muestra uno u otro (CSS), nunca los dos. */}
            <span className="st-largo">Iniciar sesión</span>
            <span className="st-corto">Entrar</span>
          </a>
        </div>
      </div>
      <div className="st-credito-movil">
        <Credito tamano="chico" />
      </div>
    </header>
  );
}
