// «Descarga la app»: el botón, el QR (no sale en celulares) y los tres pasos para instalarla.
import { RUTA_APP, URL_APP } from '../../lib/descarga-app';
import { PASOS_DESCARGA } from '../../lib/sitio/contenido';
import { QrApp } from '../componentes/QrApp';
import { Icono } from './Iconos';

export function Descarga() {
  return (
    <section id="descarga" className="st-franja" aria-labelledby="st-descarga-titulo">
      <div className="lp-wrap st-descarga">
        <div className="col">
          <div className="st-cabeza">
            <span className="placa">Descarga la app</span>
            <h2 id="st-descarga-titulo" className="sec-h">
              Llévala en tu celular.
            </h2>
            <p className="lede">La app es para Android. Se entra con la cuenta con la que te invitó tu parroquia.</p>
          </div>
          <div className="st-descarga-boton">
            <a className="btn btn-primary btn-lg" href={RUTA_APP} target="_blank" rel="noopener">
              Descargar para Android <Icono nombre="descargar" />
            </a>
            <span>Android 7 o más nuevo · desde Google Drive</span>
          </div>
          <ol className="st-descarga-pasos">
            {PASOS_DESCARGA.map((p, i) => (
              <li key={p.titulo}>
                <span className="st-descarga-numero" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="col st-descarga-qr">
          <QrApp tamano={232} />
          <b>Escanéalo con la cámara</b>
          <span>{URL_APP.replace('https://', '')}</span>
        </div>
      </div>
    </section>
  );
}
