'use client';
// La capa de la cámara (rotulos.html) con un rótulo de ejemplo, sobre la foto de la cámara: las miniaturas de la
// galería de Rótulos y las vistas previas de al lado. Solo se mira: ni foco ni clics.
import { useMemo, useRef } from 'react';
import { CELEBRANTE_EJEMPLO, TEXTOS_EJEMPLO } from '../../../../../lib/editor/rotulos-ejemplo';
import { configParaVistaPrevia, mensajeVistaPrevia } from '../../../../../lib/vista-previa';
import { useBorrador } from '../ProveedorBorrador';
import { useEnvioAlMarco } from '../useEnvioAlMarco';

/** `rotulo`: el id del rótulo de la misa dominical, o «ninguno» para ver la barra. */
export function CamaraRotulo({ rotulo }: { rotulo: string }) {
  const { datos, borrador, urls } = useBorrador();
  const claves = useMemo(() => datos.tiposComunes.map((t) => t.clave), [datos.tiposComunes]);
  const estado = {
    rotulo,
    celebrante: CELEBRANTE_EJEMPLO,
    celebranteRol: 'CELEBRANTE',
    ...TEXTOS_EJEMPLO,
    mostrarLogo: true,
    mostrarEnVivo: true,
    mostrarBarra: true,
  };
  const mensaje = mensajeVistaPrevia(configParaVistaPrevia(borrador, 'dominical', claves), urls, 'dominical', estado);
  const marco = useRef<HTMLIFrameElement | null>(null);
  const src = `/${datos.slug}/rotulos.html?vista-previa=1`;
  const alCargar = useEnvioAlMarco(marco, mensaje, src);
  return (
    <span className="pv-camara">
      <iframe ref={marco} className="pv-camara-marco" src={src} title={`Ejemplo: ${rotulo}`} loading="lazy" tabIndex={-1} aria-hidden="true" onLoad={alCargar} />
    </span>
  );
}
