import Link from 'next/link';
import type { ReactNode } from 'react';
import { CREDITO } from '../../lib/sitio/contenido';
import { BotonTema } from '../sitio/BotonTema';
import { clasesBoton } from './Boton';
import { Visor } from './Marcas';

export interface UsuarioEncabezado {
  etiqueta: string;
  inicial: string;
}

/** «Revisar y publicar»: adónde lleva y si esa es la página abierta. */
export interface PublicarEncabezado {
  href: string;
  actual?: boolean;
}

const SUBTITULO = CREDITO;

/**
 * Barra de arriba (64 px, fondo de superficie con línea abajo): la marca Visor y «Parroquia en Vivo» con su
 * subtítulo; a la derecha, el botón de modo claro/oscuro y, con `usuario`, el nombre y el avatar, que enlazan
 * a Mi cuenta (Decisión 5). En el editor (`variante="editor"`) van antes el estado del guardado y el chip del
 * borrador (`chip`) y, con `publicar`, el botón «Revisar y publicar». En las pantallas de acceso no hay usuario.
 */
export function Encabezado({
  subtitulo = SUBTITULO,
  usuario,
  enlaceInicio,
  variante = 'general',
  chip,
  publicar,
}: {
  subtitulo?: string;
  usuario?: UsuarioEncabezado;
  enlaceInicio?: boolean;
  variante?: 'general' | 'editor';
  chip?: ReactNode;
  publicar?: PublicarEncabezado;
}) {
  const marca = (
    <>
      <Visor tamano={30} />
      <span className="pv-encabezado-titulos">
        <span className="pv-encabezado-titulo">
          Parroquia <em>en Vivo</em>
        </span>
        <span className="pv-encabezado-sub">{subtitulo}</span>
      </span>
    </>
  );
  const enEditor = variante === 'editor';
  return (
    <header className={usuario ? `pv-encabezado pv-encabezado--${variante}` : 'pv-encabezado'}>
      {enlaceInicio ? (
        <Link href="/editor" className="pv-marca">
          {marca}
        </Link>
      ) : (
        <div className="pv-marca">{marca}</div>
      )}
      <div className={usuario ? `pv-encabezado-acciones pv-usuario-zona pv-usuario-zona--${variante}` : 'pv-encabezado-acciones'}>
        {usuario && enEditor && chip}
        {usuario && enEditor && publicar && (
          <Link
            href={publicar.href}
            className={clasesBoton('primario', false, false, 'pv-encabezado-publicar')}
            aria-current={publicar.actual ? 'page' : undefined}
          >
            Revisar y publicar
          </Link>
        )}
        <BotonTema className={clasesBoton('secundario', false, false, 'pv-boton-icono')} />
        {usuario && (
          <Link href="/editor/cuenta" className={`pv-usuario pv-usuario--${variante}`} aria-label={`Mi cuenta: ${usuario.etiqueta}`}>
            <span className="pv-usuario-etiqueta">{usuario.etiqueta}</span>
            <span className="pv-avatar" aria-hidden="true">
              {usuario.inicial}
            </span>
          </Link>
        )}
      </div>
    </header>
  );
}
