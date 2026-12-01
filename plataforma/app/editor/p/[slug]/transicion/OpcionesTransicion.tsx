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
  { valor: 'logo', texto: 'Con el isotipo' },
  { valor: 'patrono', texto: 'Con el patrono' },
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
      <li>
        <span>Descarga el video de la transición.</span>
      </li>
      <li>
        <span>
          En OBS, abre <b>Transiciones de escena</b> y agrega una de tipo <b>Stinger</b>.
        </span>
      </li>
      <li>
        <span>
          Elige el archivo descargado y pon <b>Punto de transición</b> en {`${puntoTransicionMs(duracion)} ms`}.
        </span>
      </li>
      <li>
        <span>Márcala como transición por defecto.</span>
      </li>
    </ol>
  );
}
