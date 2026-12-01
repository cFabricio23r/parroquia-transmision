'use client';
// Títulos en cámara (tablero W-titulos): la lista de la parroquia para la parte blanca de la barra sobre la
// cámara. El panel los muestra como botones en En vivo; los topes (12 títulos, 40 caracteres) son los de vicaria
// (`validarConfig`, `_validarTitulosCamara`).
import { useState } from 'react';
import { Boton } from '../../../../componentes/Boton';
import { CajaInfo } from '../../../../componentes/CajaInfo';
import { Conteo } from '../../../../componentes/Conteo';
import { Grupo } from '../../../../componentes/Grupo';
import { Icono } from '../../../../componentes/Icono';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador, useNotaVistaPrevia } from '../ProveedorBorrador';
import { CamaraRotulo } from '../rotulos/CamaraRotulo';
import { ListaTitulos, MAX_TITULO_CAMARA } from './ListaTitulos';

export { MAX_TITULO_CAMARA };
export const MAX_TITULOS_CAMARA = 12;
export const TEXTO_TITULOS = 'El título de la barra que acompaña la cámara, abajo a la derecha: la celebración, el tiempo litúrgico, una fiesta.';
export const AYUDA_TITULOS_CAMARA = 'En la barra sale uno solo. Arrastra para ordenar.';
export const SIN_TITULOS_CAMARA = 'Todavía no hay títulos. Si no agregas ninguno, la barra muestra el del tipo de transmisión.';
export const NOTA_BARRA = 'Mientras quien transmite no elige otro, la barra lleva el título del tipo de transmisión.';
export const NOTA_TITULOS = 'Mientras hay un rótulo, la barra se esconde. Vuelve sola al ocultarlo.';
/** El conteo al lado del título: «3 de 12». */
export const textoConteoTitulos = (n: number) => `${n} de ${MAX_TITULOS_CAMARA}`;

/** El grupo con la lista, sin el borrador (se prueba solo). */
export function GrupoTitulos({
  titulos,
  onCambiar,
  abiertoInicial = null,
}: {
  titulos: string[];
  onCambiar: (l: string[]) => void;
  abiertoInicial?: number | null;
}) {
  const [abierto, setAbierto] = useState<number | null>(abiertoInicial);
  return (
    <Grupo
      id="pv-titulos-camara-titulo"
      className="pv-titulos-camara"
      titulo="Títulos"
      junto={<Conteo texto={textoConteoTitulos(titulos.length)} unidad="títulos" />}
      texto={AYUDA_TITULOS_CAMARA}
      accion={
        <Boton
          variante="secundario"
          compacto
          disabled={titulos.length >= MAX_TITULOS_CAMARA}
          onClick={() => {
            onCambiar([...titulos, '']);
            setAbierto(titulos.length);
          }}
        >
          <Icono nombre="plus" tamano={14} />
          Nuevo título
        </Boton>
      }
    >
      {titulos.length === 0 ? (
        <p className="pv-vacio">{SIN_TITULOS_CAMARA}</p>
      ) : (
        <ListaTitulos titulos={titulos} onCambiar={onCambiar} abierto={abierto} onAbrir={setAbierto} />
      )}
    </Grupo>
  );
}

export function SeccionTitulos() {
  const { borrador, cambiar } = useBorrador();
  useNotaVistaPrevia(
    <span className="pv-previa-notas">
      <span className="pv-campo-ayuda">{NOTA_BARRA}</span>
      <span className="pv-previa-otra">
        <span className="pv-rotulito">Con un rótulo arriba</span>
        <CamaraRotulo rotulo="evangelio" />
        <span className="pv-campo-ayuda">{NOTA_TITULOS}</span>
      </span>
    </span>,
    'titulos',
  );
  const titulos = Array.isArray(borrador.titulosCamara) ? borrador.titulosCamara.map((t) => (typeof t === 'string' ? t : '')) : [];

  return (
    <>
      <CabezaSeccion id="pv-titulo-titulos" titulo="Títulos en cámara" texto={TEXTO_TITULOS} />
      <section className="pv-seccion-form" aria-labelledby="pv-titulo-titulos">
        <GrupoTitulos titulos={titulos} onCambiar={(l) => cambiar('titulosCamara', l)} />
        <CajaInfo icono="phone">Quien transmite puede elegir otro título de esta lista desde la app.</CajaInfo>
      </section>
    </>
  );
}
