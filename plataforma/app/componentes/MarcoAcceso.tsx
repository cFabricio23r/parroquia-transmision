import type { ReactNode } from 'react';
import { BotonTema } from '../sitio/BotonTema';
import { clasesBoton } from './Boton';
import { ID_CONTENIDO, Marca, SaltarAlContenido } from './Encabezado';
import { Icono, type NombreIcono } from './Icono';
import { Credito } from './Marcas';

/** La foto del panel: la misma de la página de inicio (una misa transmitida con sus rótulos). */
const FOTO_PANEL = '/sitio/img/misa-evangelio-chica.jpg';

const PUNTOS: readonly { icono: NombreIcono; titulo: string; texto: string }[] = [
  { icono: 'video', titulo: 'Transmite desde el celular', texto: 'La app pone pantallas, rótulos y avisos sobre la cámara.' },
  { icono: 'monitor', titulo: 'Lo mismo en OBS', texto: 'Desde la computadora, OBS usa los mismos diseños.' },
  { icono: 'users', titulo: 'Varias parroquias, un sistema', texto: 'Cada parroquia carga su identidad; la vicaría lo administra.' },
];

/**
 * Pantallas de acceso (tableros W-entrar, W-invitacion, W-olvide…): sin barra de arriba. A la izquierda el panel de
 * marca (siempre oscuro) y a la derecha el formulario de 400 px, con el modo arriba y los enlaces legales al pie.
 * Por debajo de 900 px queda solo el formulario. En el código el formulario va primero.
 */
export function MarcoAcceso({ children }: { children: ReactNode }) {
  return (
    <div className="pv-acceso-marco">
      <div className="pv-acceso-lado">
        <SaltarAlContenido />
        <div className="pv-acceso-marca">
          <Marca />
        </div>
        <span className="pv-acceso-tema">
          <BotonTema className={clasesBoton('fantasma', true, false, 'pv-boton-icono')} />
        </span>
        <main id={ID_CONTENIDO} tabIndex={-1} className="pv-acceso">
          {children}
        </main>
        <p className="pv-acceso-pie">
          envivo.parroquiaciudadarce.org · <a href="/privacidad">Privacidad</a> · <a href="/terminos">Términos</a>
        </p>
      </div>
      <aside className="pv-acceso-panel pv-siempre-oscuro" aria-label="Parroquia en Vivo">
        <div className="pv-acceso-franja" aria-hidden="true" />
        <div className="pv-acceso-panel-cuerpo">
          <div className="pv-marca">
            <Marca visor={30} clase="pv-encabezado-titulo--grande" />
          </div>
          <p className="pv-acceso-lema">
            La misa de tu parroquia, <em>en vivo</em> y bien presentada.
          </p>
          <figure className="pv-acceso-foto">
            <img
              src={FOTO_PANEL}
              alt="Una misa transmitida en vivo, con el rótulo del Evangelio sobre la imagen."
              width={704}
              height={396}
              decoding="async"
            />
            <figcaption>
              <span>
                <Icono nombre="facebook" tamano={12} />
                Inmaculada Concepción de María, Ciudad Arce
              </span>
              <span>00:21:40 · 149 viendo</span>
            </figcaption>
          </figure>
          <ul className="pv-acceso-lista">
            {PUNTOS.map((p) => (
              <li key={p.titulo}>
                <Icono nombre={p.icono} tamano={18} />
                <div>
                  <b>{p.titulo}</b>
                  <span>{p.texto}</span>
                </div>
              </li>
            ))}
          </ul>
          <Credito tamano="medio" clase="pv-credito" />
        </div>
      </aside>
    </div>
  );
}
