// Pie de la página de inicio: marca, crédito, páginas legales y contacto.
import { CONTACTO, PAGINAS_LEGALES } from '../../lib/legal';
import { PARROQUIA } from '../../lib/sitio/contenido';
import { Credito, MarcaPalabra, Visor } from './Marcas';

const TITULOS_CORTOS: Record<string, string> = {
  '/privacidad': 'Privacidad',
  '/terminos': 'Términos',
  '/eliminar-datos': 'Eliminar mis datos',
};

export function Pie() {
  return (
    <footer className="foot">
      <div className="st-franja-pie" aria-hidden="true">
        <div className="franja" />
      </div>
      <div className="lp-wrap st-pie">
        <div className="col st-pie-marca">
          <div className="row" style={{ gap: 10 }}>
            <Visor tamano={30} />
            <MarcaPalabra tamano={17} />
          </div>
          <p>La misa en vivo para las parroquias de la vicaría, desde un celular.</p>
        </div>
        <div className="col st-pie-credito foot-credit">
          <Credito tamano="grande" />
          <p>{PARROQUIA} · Ciudad Arce, La Libertad</p>
        </div>
        <div className="col st-pie-enlaces">
          <nav aria-label="Legal">
            {PAGINAS_LEGALES.map((p) => (
              <a key={p.ruta} href={p.ruta}>
                {TITULOS_CORTOS[p.ruta] ?? p.titulo}
              </a>
            ))}
          </nav>
          <a href={CONTACTO.href} rel="noopener">
            Escríbenos por Facebook
          </a>
        </div>
      </div>
    </footer>
  );
}
