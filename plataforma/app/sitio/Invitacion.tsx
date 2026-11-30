// Banda de cierre: quien ya tiene invitación entra; quien no, sabe con quién hablar.
import { CONTACTO } from '../../lib/legal';
import { RUTA_ENTRAR } from '../../lib/sitio/contenido';
import { Icono } from './Iconos';
import { Isotipo } from './Marcas';

export function Invitacion() {
  return (
    <section className="band" aria-labelledby="st-invitacion-titulo">
      <div className="lp-wrap st-banda">
        <div className="st-banda-fondo" aria-hidden="true">
          <Isotipo alto={218} tinta="#fff" />
        </div>
        <div className="col st-banda-texto">
          <h2 id="st-invitacion-titulo" className="sec-h">
            ¿Ya tienes una invitación?
          </h2>
          <p>
            Entra con el correo con el que te invitaron. Si tu parroquia quiere sumarse, escribe a Comunicaciones de la Parroquia
            Ciudad Arce y te decimos cómo.
          </p>
          <div>
            <a className="btn btn-lg btn-w" href={RUTA_ENTRAR}>
              Iniciar sesión <Icono nombre="flecha" />
            </a>
          </div>
          <div>
            <a className="st-banda-contacto" href={CONTACTO.href} rel="noopener">
              Escríbenos por Facebook para pedir acceso
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
