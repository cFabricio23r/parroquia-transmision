'use client';
// Marco del editor (todos los artboards F): encabezado con el estado del guardado y el chip del
// borrador, menú lateral con el punto de cada sección y el <main> con la disposición de la sección.
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { textoChipBorrador } from '../../../../lib/editor/cambios';
import { horaDeGuardado } from '../../../../lib/editor/hora';
import { hrefSeccion, seccionDeRuta, seccionesDelMenu, sinChipBorrador, usaBorrador, vistaPreviaDeRuta } from '../../../../lib/editor/secciones';
import { Boton } from '../../../componentes/Boton';
import { CajaInfo } from '../../../componentes/CajaInfo';
import { Encabezado, ID_CONTENIDO } from '../../../componentes/Encabezado';
import { Icono } from '../../../componentes/Icono';
import { MenuLateral } from '../../../componentes/MenuLateral';
import { AvisoGuardado } from './AvisoGuardado';
import { GuardiaSalida } from './GuardiaSalida';
import { PanelVistaPrevia } from './PanelVistaPrevia';
import { useBorrador } from './ProveedorBorrador';

export const NOTA_MENU = 'Todo queda como borrador hasta que publicas.';
export const AVISO_CELULAR =
  'El editor está pensado para una computadora. Desde el celular puedes mirar, pero para editar usa una pantalla más grande.';

/**
 * Decisión 6: «Guardando…» mientras hay algo por guardar, «Guardado» al día, «Cambios sin guardar» si falló
 * o si un formulario (como «Editar aviso») tiene lo escrito sin guardar.
 */
export function textoGuardado(estado: string, formularioSinGuardar = false): string {
  if (formularioSinGuardar) return 'Cambios sin guardar';
  if (estado === 'guardado') return 'Guardado';
  if (estado === 'guardando' || estado === 'pendiente') return 'Guardando…';
  return 'Cambios sin guardar';
}

export function MarcoEditor({ children }: { children: ReactNode }) {
  const { datos, borrador, guardado, estados, cambios, formularios, urls } = useBorrador();
  const formularioSinGuardar = Object.values(formularios).some((f) => f.sucio);
  const pathname = usePathname() ?? '';
  const actual = seccionDeRuta(pathname, datos.slug);
  const ruta = vistaPreviaDeRuta(pathname, datos.slug);
  const nombre = (typeof borrador.nombre === 'string' && borrador.nombre.trim()) || datos.nombreParroquia;
  const chip = textoChipBorrador(cambios.length, datos.publicada?.numero ?? null);

  const textoEstado = textoGuardado(guardado.estado, formularioSinGuardar);
  const guardadoAlDia = textoEstado === 'Guardado';
  const conChip = !sinChipBorrador(pathname, datos.slug);
  const hora = guardadoAlDia ? horaDeGuardado(guardado.actualizadoEn) : null;
  // El logo de la parroquia en la barra: el blanco en modo oscuro y el de color en claro.
  const logos = (borrador.logos ?? {}) as Record<string, { src?: unknown } | undefined>;
  const urlLogo = (l: { src?: unknown } | undefined) => (typeof l?.src === 'string' ? urls[l.src] : undefined);
  const logoBlanco = urlLogo(logos.blanco);
  const logoColor = urlLogo(logos.color);
  const logo =
    logoBlanco || logoColor ? (
      <>
        {logoBlanco && <img src={logoBlanco} alt="" className={logoColor ? 'pv-logo-oscuro' : undefined} />}
        {logoColor && <img src={logoColor} alt="" className={logoBlanco ? 'pv-logo-claro' : undefined} />}
      </>
    ) : undefined;

  return (
    <div className="pv-editor">
      <Encabezado
        parroquia={{ nombre, logo, href: datos.variasParroquias ? '/editor' : undefined }}
        usuario={datos.usuario}
        variante="editor"
        enlaceInicio
        publicar={{ href: hrefSeccion(datos.slug, 'publicar'), actual: actual.id === 'publicar' }}
        acciones={
          <Boton variante="fantasma" compacto href={`${hrefSeccion(datos.slug, 'resumen')}#pv-resumen-links-titulo`} className="pv-encabezado-obs">
            <Icono nombre="external" tamano={14} />
            <span className="pv-boton-texto">Abrir en OBS</span>
          </Boton>
        }
        chip={
          <div className="pv-guardado-zona">
            {/* Mientras se guarda o falta guardar, solo eso; al día, los cambios sin publicar y la hora. */}
            {conChip && guardadoAlDia && (
              <span className={chip.tono === 'verde' ? 'pv-chip-borrador pv-chip-borrador--verde' : 'pv-chip-borrador'}>{chip.texto}</span>
            )}
            {textoEstado === 'Guardando…' && <span className="pv-giro" aria-hidden="true" />}
            {textoEstado === 'Cambios sin guardar' && <span className="pv-guardado-punto" aria-hidden="true" />}
            <span className={guardadoAlDia ? 'pv-guardado pv-guardado--al-dia' : 'pv-guardado'} role="status">
              {textoEstado}
            </span>
            {hora && <span className="pv-guardado-hora">{hora}</span>}
          </div>
        }
      />
      <div className="pv-editor-cuerpo">
        <MenuLateral
          items={seccionesDelMenu().map(({ seccion: s, grupo }) => ({
            href: hrefSeccion(datos.slug, s.id),
            texto: s.texto,
            icono: s.icono,
            actual: s.id === actual.id,
            estado: usaBorrador(s.id) ? estados[s.id].estado : undefined,
            grupo,
          }))}
          pie={NOTA_MENU}
          credito
        />
        <main
          id={ID_CONTENIDO}
          tabIndex={-1}
          className={`pv-editor-main pv-editor-main--${ruta.disposicion}`}
        >
          <div className="pv-editor-celular">
            <CajaInfo>{AVISO_CELULAR}</CajaInfo>
          </div>
          <AvisoGuardado />
          <div className="pv-editor-form">{children}</div>
          <PanelVistaPrevia />
        </main>
      </div>
      <GuardiaSalida />
    </div>
  );
}
