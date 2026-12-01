'use client';
// Transición (pantallas más opciones, #3): la animación de OBS con la identidad de la parroquia. La versión y
// la duración se guardan en el borrador (mejora 6) y, al publicar, también las usa la app. La vista previa la
// repite así; «Descargar la transición» arma el video en el navegador con los cuadros de esa misma página (lo que
// se ve es lo que se baja) y lo baja para cargarlo en OBS como Stinger.
import { useEffect, useState } from 'react';
import {
  armarTransicion,
  FRECUENCIA_SONIDO,
  nombreArchivoTransicion,
  puedeArmarTransicion,
  transicionDeBorrador,
  type SonidoTransicion,
  type VersionTransicion,
} from '../../../../../lib/editor/transicion';
import { Boton } from '../../../../componentes/Boton';
import { CajaInfo } from '../../../../componentes/CajaInfo';
import { Icono } from '../../../../componentes/Icono';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador } from '../ProveedorBorrador';
import { CuadrosTransicion } from './CuadrosTransicion';
import { OpcionesTransicion, PasosObs } from './OpcionesTransicion';

export { NOTA_SIN_PATRONO } from './OpcionesTransicion';

export const TEXTO_TRANSICION = 'El video corto que pasa entre una escena y otra en OBS.';
export const NOTA_APP_TRANSICION = 'La app del celular ya trae la transición; no tienes que hacer nada.';
export const NOTA_SIN_NAVEGADOR = 'Para descargarla, abre el editor en Chrome o Edge.';
export const NOTA_DESCARGAR_DE_NUEVO = 'Si cambias el logo, los colores o el nombre, vuelve a descargarla.';
const ERROR_ARMAR = 'No se pudo armar el video. Espera a que se vea la vista previa y vuelve a intentarlo.';

/** Lo que expone vicaria/transicion.html dentro del iframe de la vista previa. */
interface VentanaTransicion extends Window {
  transicion?: { listo: Promise<void>; cuadro(t: number): unknown; duracion?: number | null };
  sonidoTransicion?: (frecuencia: number, duracion: number) => SonidoTransicion;
}

/** La ventana de la vista previa, cuando ya muestra la transición en la versión pedida. */
function ventanaDeLaVistaPrevia(version: VersionTransicion): VentanaTransicion | null {
  const marco = document.querySelector<HTMLIFrameElement>('iframe.pv-previa-marco');
  const w = marco?.contentWindow as VentanaTransicion | null | undefined;
  if (!w || !w.transicion || !w.sonidoTransicion) return null;
  if (!w.location.search.includes(`version=${version}`)) return null;
  return w;
}

function bajar(archivo: Blob, nombre: string) {
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function SeccionTransicion() {
  const { datos, borrador, cambiar } = useBorrador();
  const { version, duracion } = transicionDeBorrador(borrador);
  // null mientras se pregunta al navegador si puede armar VP9 con transparencia.
  const [puede, setPuede] = useState<boolean | null>(null);
  const [armando, setArmando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    puedeArmarTransicion().then((p) => vivo && setPuede(p));
    return () => {
      vivo = false;
    };
  }, []);

  const descargar = async () => {
    if (armando || !puede) return;
    setError(null);
    setArmando(true);
    try {
      const w = ventanaDeLaVistaPrevia(version);
      if (!w?.transicion || !w.sonidoTransicion) throw new Error('La vista previa no está lista.');
      await w.transicion.listo;
      const transicion = w.transicion;
      // el borrador llega a la vista previa por mensaje: si todavía tiene la duración de antes, no se arma
      if (transicion.duracion !== duracion) throw new Error('La vista previa no está lista.');
      const lienzo = w.document.getElementById('lienzo') as HTMLCanvasElement | null;
      if (!lienzo) throw new Error('La vista previa no está lista.');
      const archivo = await armarTransicion(
        (t) => {
          transicion.cuadro(t);
          return lienzo;
        },
        w.sonidoTransicion(FRECUENCIA_SONIDO, duracion),
        duracion,
      );
      bajar(archivo, nombreArchivoTransicion(datos.slug, version));
    } catch {
      setError(ERROR_ARMAR);
    } finally {
      setArmando(false);
    }
  };

  return (
    <>
      <CabezaSeccion titulo={<span id="pv-titulo-transicion">Transición</span>} texto={TEXTO_TRANSICION} />
      <section className="pv-seccion-form" aria-labelledby="pv-titulo-transicion">
        <div className="pv-transicion-opciones">
          <OpcionesTransicion borrador={borrador} onCambiar={(t) => cambiar('transicion', t)} deshabilitado={armando} />
        </div>
        <span className="pv-transicion-duracion" aria-hidden="true">
          <Icono nombre="play" tamano={12} />
          {duracion} s
        </span>
        <div className="pv-transicion-abajo">
          <CuadrosTransicion />
          <div className="pv-transicion-descarga">
            <Boton
              onClick={descargar}
              disabled={puede === false || armando || undefined}
              aria-describedby={puede === false ? 'pv-transicion-sin-navegador' : 'pv-transicion-formato'}
            >
              <Icono nombre="download" />
              {armando ? 'Armando el video…' : 'Descargar la transición'}
            </Boton>
            {puede === false ? (
              <span id="pv-transicion-sin-navegador" className="pv-campo-ayuda">
                {NOTA_SIN_NAVEGADOR}
              </span>
            ) : (
              <span id="pv-transicion-formato" className="pv-campo-ayuda">{`Video .webm con transparencia · ${duracion} s`}</span>
            )}
            {error && (
              <span className="pv-campo-error" role="alert">
                {error}
              </span>
            )}
          </div>
        </div>
        <div className="pv-transicion-obs">
          <h2 className="pv-subtitulo">Cómo cargarla en OBS</h2>
          <PasosObs duracion={duracion} />
          <div className="pv-transicion-obs-pie">
            <CajaInfo icono="refresh">{NOTA_DESCARGAR_DE_NUEVO}</CajaInfo>
            <CajaInfo icono="phone">{NOTA_APP_TRANSICION}</CajaInfo>
          </div>
        </div>
      </section>
    </>
  );
}
