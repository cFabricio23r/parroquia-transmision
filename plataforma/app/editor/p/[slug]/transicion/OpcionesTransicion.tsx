'use client';
// La elección de la transición (mejora 6): versión y duración, guardadas en el borrador. Sin estado propio: lo
// que se ve sale del borrador y cada toque devuelve la elección completa con elegirTransicion.
import {
  DURACIONES_TRANSICION,
  elegirTransicion,
  puntoTransicionMs,
  transicionDeBorrador,
  versionesTransicion,
  type AjustesTransicion,
  type DuracionTransicion,
  type VersionTransicion,
} from '../../../../../lib/editor/transicion';
import { Segmentado } from '../../../../componentes/Segmentado';

export const NOTA_SIN_PATRONO = 'Sube la imagen del patrono en Patrono y fiesta para usar esta versión.';

const OPCIONES_VERSION: { valor: VersionTransicion; texto: string }[] = [
  { valor: 'logo', texto: 'Solo el logo' },
  { valor: 'patrono', texto: 'Con la imagen del patrono' },
];

/** `deshabilitado`: mientras se arma el video, cambiar la duración dejaría un archivo cortado (revisión final). */
export function OpcionesTransicion({
  borrador,
  onCambiar,
  deshabilitado,
}: {
  borrador: object;
  onCambiar: (t: AjustesTransicion) => void;
  deshabilitado?: boolean;
}) {
  const { version, duracion } = transicionDeBorrador(borrador);
  const conPatrono = versionesTransicion(borrador).includes('patrono');
  return (
    <>
      <Segmentado
        etiqueta="Versión"
        opciones={OPCIONES_VERSION.map((o) => ({ ...o, deshabilitada: o.valor === 'patrono' && !conPatrono }))}
        valor={version}
        onCambiar={(v) => onCambiar(elegirTransicion(borrador, { version: v }))}
        deshabilitado={deshabilitado}
        nota={conPatrono ? undefined : NOTA_SIN_PATRONO}
      />
      <Segmentado
        etiqueta="Duración"
        opciones={DURACIONES_TRANSICION.map((d) => ({ valor: String(d), texto: `${d} s` }))}
        valor={String(duracion)}
        onCambiar={(v) => onCambiar(elegirTransicion(borrador, { duracion: Number(v) as DuracionTransicion }))}
        deshabilitado={deshabilitado}
      />
    </>
  );
}

/** Los pasos para cargarla en OBS: el punto de transición es la mitad de la duración elegida. */
export function PasosObs({ duracion }: { duracion: DuracionTransicion }) {
  return (
    <ol>
      <li>En OBS, en el cuadro «Transiciones de escena», toca el botón «+» y elige «Stinger».</li>
      <li>En «Archivo de video», elige el archivo que descargaste.</li>
      <li>{`En «Punto de transición», escribe ${puntoTransicionMs(duracion)} ms y toca «Aceptar».`}</li>
    </ol>
  );
}
