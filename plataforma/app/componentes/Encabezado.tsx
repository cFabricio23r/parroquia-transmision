import Link from 'next/link';
import type { ReactNode } from 'react';
import { BotonTema } from '../sitio/BotonTema';
import { clasesBoton } from './Boton';
import { Icono } from './Icono';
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

/** La parroquia que se edita: su nombre y su logo. Con `href` se puede cambiar de parroquia. */
export interface ParroquiaEncabezado {
  nombre: string;
  logo?: ReactNode;
  href?: string;
}

/** El id del <main> de cada página: el destino de «Saltar al contenido». Va con `tabIndex={-1}`. */
export const ID_CONTENIDO = 'pv-contenido';

/** Lo primero que recibe el foco: salta la barra (y el menú) hasta el contenido. Solo se ve enfocado. */
export function SaltarAlContenido() {
  return (
    <a href={`#${ID_CONTENIDO}`} className="pv-saltar pv-solo-lectores pv-solo-lectores--foco">
      Saltar al contenido
    </a>
  );
}

/** La marca: el Visor y «Parroquia en Vivo». */
export function Marca({ visor = 24, clase }: { visor?: number; clase?: string }) {
  return (
    <>
      <Visor tamano={visor} />
      <span className={clase ? `pv-encabezado-titulo ${clase}` : 'pv-encabezado-titulo'}>
        Parroquia <em>en Vivo</em>
      </span>
    </>
  );
}

/**
 * Barra de arriba (56 px, línea abajo): la marca; en el editor, la parroquia (`parroquia`) y, en la
 * administración, `titulo`. A la derecha, en el editor, el estado del borrador (`chip`) y los enlaces
 * (`acciones`); después el botón de modo, «Revisar y publicar» (`publicar`) y el avatar, que lleva a Mi cuenta
 * (Decisión 5; su nombre va en la etiqueta accesible). Antes de todo, «Saltar al contenido».
 */
export function Encabezado({
  usuario,
  enlaceInicio,
  variante = 'general',
  parroquia,
  titulo,
  chip,
  acciones,
  publicar,
}: {
  usuario?: UsuarioEncabezado;
  enlaceInicio?: boolean;
  variante?: 'general' | 'editor';
  parroquia?: ParroquiaEncabezado;
  titulo?: string;
  chip?: ReactNode;
  acciones?: ReactNode;
  publicar?: PublicarEncabezado;
}) {
  const marca = <Marca />;
  const enEditor = variante === 'editor';
  return (
    <header className={usuario ? `pv-encabezado pv-encabezado--${variante}` : 'pv-encabezado'}>
      <SaltarAlContenido />
      {enlaceInicio ? (
        <Link href="/editor" className="pv-marca">
          {marca}
        </Link>
      ) : (
        <div className="pv-marca">{marca}</div>
      )}
      {parroquia && (
        <>
          <span className="pv-encabezado-linea" aria-hidden="true" />
          {parroquia.href ? (
            <Link href={parroquia.href} className="pv-encabezado-parroquia" title="Cambiar de parroquia">
              {parroquia.logo}
              <span className="pv-encabezado-parroquia-nombre">{parroquia.nombre}</span>
              <span className="pv-solo-lectores">: cambiar de parroquia</span>
              <Icono nombre="chev" tamano={14} clase="pv-icono--suave" />
            </Link>
          ) : (
            <span className="pv-encabezado-parroquia">
              {parroquia.logo}
              <span className="pv-encabezado-parroquia-nombre">{parroquia.nombre}</span>
            </span>
          )}
        </>
      )}
      {titulo && (
        <>
          <span className="pv-encabezado-linea" aria-hidden="true" />
          <span className="pv-encabezado-contexto">{titulo}</span>
        </>
      )}
      <div className={usuario ? `pv-encabezado-acciones pv-usuario-zona pv-usuario-zona--${variante}` : 'pv-encabezado-acciones'}>
        {usuario && enEditor && chip}
        {usuario && enEditor && chip && acciones && <span className="pv-encabezado-linea pv-encabezado-linea--acciones" aria-hidden="true" />}
        {usuario && acciones}
        <BotonTema className={clasesBoton('fantasma', true, false, 'pv-boton-icono')} />
        {usuario && enEditor && publicar && (
          <Link
            href={publicar.href}
            className={clasesBoton('primario', false, false, 'pv-encabezado-publicar')}
            aria-current={publicar.actual ? 'page' : undefined}
          >
            Revisar y publicar
          </Link>
        )}
        {usuario && (
          <Link href="/editor/cuenta" className={`pv-usuario pv-usuario--${variante}`} aria-label={`Mi cuenta: ${usuario.etiqueta}`} title={usuario.etiqueta}>
            <span className="pv-avatar" aria-hidden="true">
              {usuario.inicial}
            </span>
          </Link>
        )}
      </div>
    </header>
  );
}
