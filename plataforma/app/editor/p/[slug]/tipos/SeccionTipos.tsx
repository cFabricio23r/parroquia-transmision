'use client';
// F7 · Tipos de transmisión (tablero W-tipos): la tabla de los comunes (con el grupo de la novena) y los
// propios: cuántos rótulos ofrece, con qué empieza, su interruptor «En el panel» y «Textos e imagen»
// (plan 4, Decisiones 13–16). Los interruptores escriben enseguida; abrir la página no escribe nada.
import { useMemo } from 'react';
import {
  conFila,
  filaEncendida,
  filasComunes,
  MAX_PROPIOS,
  MENSAJE_MAX_PROPIOS,
  MENSAJE_ULTIMO_TIPO,
  portadaDeTipo,
  puedeApagar,
  rotulosEnPanel,
  TEXTOS_PORTADA,
  type Portada,
} from '../../../../../lib/editor/tipos';
import { Boton } from '../../../../componentes/Boton';
import { CajaInfo } from '../../../../componentes/CajaInfo';
import { Chip } from '../../../../componentes/Chip';
import { Conteo } from '../../../../componentes/Conteo';
import { Icono } from '../../../../componentes/Icono';
import { Interruptor } from '../../../../componentes/Interruptor';
import { Tabla } from '../../../../componentes/Tabla';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador } from '../ProveedorBorrador';

export const TEXTO_TIPOS = 'Cada tipo trae sus textos, su portada y los rótulos en el orden de la celebración.';
export const NOTA_APAGAR = 'Apaga los que no uses esta temporada: no se borran.';
export const NOTA_TIPOS =
  'Los comunes los mantiene Comunicaciones Parroquia Ciudad Arce para todas las parroquias. Si cambias sus textos o su imagen, el cambio es solo para tu parroquia.';
export const NOTA_PROPIO_SIEMPRE = 'Los tipos propios siempre están en el panel. Para quitarlo, bórralo desde «Textos e imagen».';

/** El conteo al lado del título: cuántos tipos de la lista se ven en el panel. */
export const textoConteoTipos = (enPanel: number, total: number) => `${enPanel} de ${total} en el panel`;

type Objeto = Record<string, unknown>;
const objeto = (v: unknown): Objeto => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Objeto) : {});

export function SeccionTipos() {
  const { datos, borrador, cambiar } = useBorrador();
  const filas = useMemo(() => filasComunes(datos.tiposComunes), [datos.tiposComunes]);
  const tipos = borrador.tipos;
  const propios = (Array.isArray(objeto(tipos).propios) ? (objeto(tipos).propios as unknown[]) : []).map(objeto);
  const lleno = propios.length >= MAX_PROPIOS;
  const bloqueadas = filas.filter((f) => filaEncendida(tipos, f) && !puedeApagar(tipos, f));
  const base = `/editor/p/${datos.slug}/tipos`;
  // Los propios están siempre en el panel.
  const enPanel = filas.filter((f) => filaEncendida(tipos, f)).length + propios.length;

  const celdas = (id: string, nombre: string, descripcion: string, propio: boolean, portada: Portada, interruptor: React.ReactNode) => [
    <span key="n" className="pv-tipo-celda">
      <span className="pv-tipo-linea">
        <b className="pv-tipo-nombre">{nombre}</b>
        {propio && <Chip tono="azul">Propio</Chip>}
      </span>
      <span className="pv-tipo-descripcion">{descripcion}</span>
    </span>,
    <span key="r">
      {rotulosEnPanel(borrador, id, datos.tiposComunes)}
      <span className="pv-solo-lectores"> rótulos</span>
    </span>,
    <span key="p" className={portada === 'ninguna' ? 'pv-tipo-sin' : undefined}>
      {TEXTOS_PORTADA[portada]}
    </span>,
    interruptor,
    <Boton key="b" variante="fantasma" compacto href={`${base}/${id}`} aria-label={`Textos e imagen de ${nombre}`}>
      Textos e imagen
    </Boton>,
  ];

  const filasTabla = [
    ...filas.map((f) => {
      const activa = filaEncendida(tipos, f);
      const bloqueada = activa && !puedeApagar(tipos, f);
      return {
        clave: f.id,
        celdas: celdas(
          f.id,
          f.nombre,
          f.descripcion,
          false,
          portadaDeTipo(tipos, f.id),
          <Interruptor
            key="i"
            etiqueta={`Mostrar ${f.nombre} en el panel`}
            activo={activa}
            bloqueado={bloqueada}
            describidoPor={bloqueada ? 'pv-tipos-ultimo' : undefined}
            onCambiar={(v) => cambiar('tipos', conFila(tipos, f, v))}
          />,
        ),
      };
    }),
    ...propios.map((p, i) => {
      const clave = String(p.clave ?? i);
      const nombre = typeof p.nombre === 'string' && p.nombre ? p.nombre : clave;
      return {
        clave: `propio:${clave}`,
        celdas: celdas(
          clave,
          nombre,
          'Creado por la parroquia.',
          true,
          portadaDeTipo(tipos, clave),
          <Interruptor key="i" etiqueta={`Mostrar ${nombre} en el panel`} activo bloqueado describidoPor="pv-tipos-propio" onCambiar={() => {}} />,
        ),
      };
    }),
  ];

  return (
    <>
      <CabezaSeccion
        titulo="Tipos de transmisión"
        chip={<Conteo texto={textoConteoTipos(enPanel, filas.length + propios.length)} />}
        texto={TEXTO_TIPOS}
        acciones={
          lleno ? (
            <>
              <span id="pv-tipos-lleno" className="pv-campo-ayuda">
                {MENSAJE_MAX_PROPIOS}
              </span>
              <Boton aria-disabled="true" aria-describedby="pv-tipos-lleno">
                <Icono nombre="plus" />
                Nuevo tipo
              </Boton>
            </>
          ) : (
            <Boton href={`${base}/nuevo`}>
              <Icono nombre="plus" />
              Nuevo tipo
            </Boton>
          )
        }
      />
      <Tabla
        etiqueta="Tipos de transmisión"
        className="pv-tabla-tipos"
        columnas={[
          { titulo: 'Tipo', ancho: 'minmax(0, 1fr)' },
          { titulo: 'Rótulos', ancho: '110px' },
          { titulo: 'Empieza con', ancho: '240px' },
          { titulo: 'En el panel', ancho: '130px' },
          { titulo: '', ancho: '170px' },
        ]}
        filas={filasTabla}
      />
      <span id="pv-tipos-propio" className="pv-solo-lectores">
        {NOTA_PROPIO_SIEMPRE}
      </span>
      {bloqueadas.length > 0 && (
        <p id="pv-tipos-ultimo" className="pv-nota-campo pv-tipos-ultimo" role="status">
          {MENSAJE_ULTIMO_TIPO}
        </p>
      )}
      <div className="pv-tipos-nota">
        <CajaInfo>{NOTA_APAGAR}</CajaInfo>
        <CajaInfo>{NOTA_TIPOS}</CajaInfo>
        {propios.length > 0 && <CajaInfo>{NOTA_PROPIO_SIEMPRE}</CajaInfo>}
      </div>
    </>
  );
}
