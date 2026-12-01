'use client';
// Los links para pegar en OBS, con «Copiar» y un anuncio para lectores de pantalla. Los usan F1
// (Resumen, con la dirección a la vista) y F12 (Publicar, solo el nombre). Uno por escena (lib/editor/links-obs.ts).
import { useEffect, useRef, useState } from 'react';
import { Boton } from '../../../componentes/Boton';
import { Grupo } from '../../../componentes/Grupo';
import { Icono } from '../../../componentes/Icono';
import { urlObs, type LinkObs } from '../../../../lib/editor/links-obs';

export type { LinkObs };

type EstadoCopia = 'listo' | 'copiado' | 'fallo';

function FilaLink({
  slug,
  etiqueta,
  archivo,
  origen,
  conRuta,
  anunciar,
}: {
  slug: string;
  etiqueta: string;
  archivo: string;
  origen: string;
  conRuta: boolean;
  anunciar(t: string): void;
}) {
  const [copia, setCopia] = useState<EstadoCopia>('listo');
  const reloj = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reloj.current), []);
  const copiar = async () => {
    let estado: EstadoCopia = 'copiado';
    try {
      await navigator.clipboard.writeText(urlObs(location.origin, slug, archivo));
      anunciar('Link copiado.');
    } catch {
      estado = 'fallo';
      anunciar('No se pudo copiar');
    }
    setCopia(estado);
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => setCopia('listo'), 2000);
  };
  return (
    <div className="pv-fila pv-resumen-link">
      <span className="pv-resumen-link-etiqueta">{etiqueta}</span>
      {conRuta && <code className="pv-mono pv-resumen-link-ruta">{origen ? urlObs(origen, slug, archivo) : `…/${slug}/${archivo}`}</code>}
      <Boton variante="secundario" compacto className="pv-resumen-copiar" onClick={copiar}>
        <Icono nombre={copia === 'copiado' ? 'check' : 'copy'} tamano={14} />
        {copia === 'copiado' ? 'Copiado' : copia === 'fallo' ? 'No se pudo copiar' : 'Copiar'}
      </Boton>
    </div>
  );
}

export function LinksObs({
  slug,
  links,
  titulo,
  nota,
  idTitulo,
  className,
  conRuta = true,
}: {
  slug: string;
  links: readonly LinkObs[];
  titulo: string;
  nota?: string;
  idTitulo: string;
  className?: string;
  /** Con la dirección completa a la vista (Resumen); sin ella, solo el nombre y «Copiar» (Publicar). */
  conRuta?: boolean;
}) {
  const [anuncio, setAnuncio] = useState('');
  // La dirección completa sale del origen donde corre el editor (local o publicado); en el servidor no se conoce.
  const [origen, setOrigen] = useState('');
  useEffect(() => setOrigen(location.origin), []);
  return (
    <Grupo id={idTitulo} titulo={titulo} texto={nota} className={className}>
      <div className="pv-filas">
        {links.map((l) => (
          <FilaLink key={l.archivo} slug={slug} etiqueta={l.etiqueta} archivo={l.archivo} origen={origen} conRuta={conRuta} anunciar={setAnuncio} />
        ))}
      </div>
      <span className="pv-solo-lectores pv-resumen-anuncio" role="status">
        {anuncio}
      </span>
    </Grupo>
  );
}
