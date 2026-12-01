'use client';
// F9 · Galería (tablero W-galeria): filtros por etiqueta con su conteo, buscador por nombre y la grilla de 5
// columnas (cada imagen abre «Editar imagen»); «Subir imagen» arriba.
import { useState } from 'react';
import {
  buscarPorNombre,
  ETIQUETAS_GALERIA,
  etiquetaDe,
  filtrar,
  imagenesDe,
  MAX_GALERIA,
  nombreDeImagen,
  type ImagenGaleria,
} from '../../../../../lib/editor/galeria';
import { Boton } from '../../../../componentes/Boton';
import { Caja, CajaInfo } from '../../../../componentes/CajaInfo';
import { Chip } from '../../../../componentes/Chip';
import { Conteo } from '../../../../componentes/Conteo';
import { Icono } from '../../../../componentes/Icono';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador } from '../ProveedorBorrador';
import { DialogoEditarImagen } from './DialogoEditarImagen';
import { DialogoSubir } from './DialogoSubir';

export const TEXTO_GALERIA = 'Las imágenes que usan las pantallas y los tipos. Cada una necesita una descripción para quien no puede verla.';
export const NOTA_CUSTODIA = 'La custodia común, la que pone Comunicaciones Parroquia Ciudad Arce, está siempre disponible, aunque no subas una propia.';
export const TEXTO_VACIA = 'Todavía no hay imágenes. Sube la primera con «Subir imagen».';
/** Cuántas imágenes hay del tope, al lado del título: «4 de 30». */
export const textoConteoGaleria = (cuantas: number) => `${cuantas} de ${MAX_GALERIA}`;
export const AVISO_SIN_DESCRIPCION = 'Agrégala desde «Editar» para que los lectores de pantalla puedan leerla.';
export const textoSinDescripcion = (n: number) => (n === 1 ? '1 imagen no tiene descripción.' : `${n} imágenes no tienen descripción.`);
/** Cuántas se muestran antes de «Ver las N restantes». */
export const PASO_GALERIA = 15;

const FILTROS: { valor: string | null; texto: string }[] = [{ valor: null, texto: 'Todas' }, ...ETIQUETAS_GALERIA];
const sinDescripcion = (im: ImagenGaleria) => !(typeof im.alt === 'string' && im.alt.trim());

export function SeccionGaleria() {
  const { borrador, urls } = useBorrador();
  const imagenes = imagenesDe(borrador.galeria);
  const [filtro, setFiltro] = useState<string | null>(null);
  const [buscado, setBuscado] = useState('');
  const [todas, setTodas] = useState(false);
  const [subir, setSubir] = useState(false);
  const [editar, setEditar] = useState<ImagenGaleria | null>(null);
  const lleno = imagenes.length >= MAX_GALERIA;
  const encontradas = buscarPorNombre(filtrar(imagenes, filtro), buscado);
  const visibles = todas ? encontradas : encontradas.slice(0, PASO_GALERIA);
  const faltan = imagenes.filter(sinDescripcion).length;
  const resultado = `${encontradas.length} ${encontradas.length === 1 ? 'imagen encontrada' : 'imágenes encontradas'}`;

  return (
    <>
      <CabezaSeccion
        titulo="Galería"
        chip={<Conteo texto={textoConteoGaleria(imagenes.length)} unidad="imágenes" />}
        texto={TEXTO_GALERIA}
        acciones={
          <>
            {lleno && (
              <span id="pv-galeria-lleno" className="pv-campo-ayuda">
                Hasta 30 imágenes.
              </span>
            )}
            <Boton ocupado={lleno} aria-describedby={lleno ? 'pv-galeria-lleno' : undefined} onClick={() => !lleno && setSubir(true)}>
              <Icono nombre="upload" />
              Subir imagen
            </Boton>
          </>
        }
      />
      {imagenes.length > 0 && (
        <div className="pv-galeria-barra">
          <div className="pv-segmentado-fila" role="group" aria-label="Filtrar por etiqueta">
            {FILTROS.map((e) => (
              <button key={e.texto} type="button" className="pv-segmento" aria-pressed={filtro === e.valor} onClick={() => setFiltro(e.valor)}>
                {e.texto} · {filtrar(imagenes, e.valor).length}
              </button>
            ))}
          </div>
          <span className="pv-campo-caja pv-campo-caja--icono pv-galeria-buscar">
            <Icono nombre="search" />
            <input
              type="search"
              className="pv-campo-control"
              aria-label="Buscar por nombre"
              placeholder="Buscar por nombre"
              value={buscado}
              onChange={(e) => setBuscado(e.target.value)}
            />
          </span>
        </div>
      )}
      {faltan > 0 && (
        <Caja tono="aviso">
          <b>{textoSinDescripcion(faltan)}</b> {AVISO_SIN_DESCRIPCION}
        </Caja>
      )}
      {visibles.length > 0 && (
        <ul className="pv-galeria-grilla">
          {visibles.map((im) => (
            <li key={im.id}>
              <button type="button" className="pv-galeria-tarjeta" aria-label={`Editar ${nombreDeImagen(im)}`} title={im.alt || undefined} onClick={() => setEditar(im)}>
                <span className="pv-galeria-imagen">
                  {urls[im.src] ? <img alt="" src={urls[im.src]} /> : <Icono nombre="image" tamano={24} />}
                  <span className="pv-galeria-lapiz">
                    <Icono nombre="edit" tamano={14} />
                    Editar
                  </span>
                  {sinDescripcion(im) && (
                    <span className="pv-galeria-falta">
                      <Chip tono="ambar">Sin descripción</Chip>
                    </span>
                  )}
                </span>
                <span className="pv-galeria-pie">
                  <span className="pv-galeria-nombre">{nombreDeImagen(im)}</span>
                  <span className="pv-campo-ayuda">{etiquetaDe(im) ?? 'Sin etiqueta'}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {imagenes.length === 0 && <p className="pv-vacio pv-galeria-vacia">{TEXTO_VACIA}</p>}
      {imagenes.length > 0 && encontradas.length === 0 && (
        <p className="pv-vacio pv-galeria-vacia">{buscado.trim() ? `Ninguna imagen tiene «${buscado.trim()}» en su nombre.` : 'No hay imágenes con esa etiqueta.'}</p>
      )}
      {encontradas.length > visibles.length && (
        <div className="pv-galeria-mas">
          <span>
            Mostrando {visibles.length} de {encontradas.length}
          </span>
          <Boton variante="fantasma" compacto onClick={() => setTodas(true)}>
            Ver las {encontradas.length - visibles.length} restantes
            <Icono nombre="chev" tamano={14} />
          </Boton>
        </div>
      )}
      <span className="pv-solo-lectores" role="status">
        {buscado.trim() ? resultado : ''}
      </span>
      <CajaInfo>{NOTA_CUSTODIA}</CajaInfo>
      <DialogoSubir abierto={subir} onCerrar={() => setSubir(false)} />
      <DialogoEditarImagen imagen={editar} onCerrar={() => setEditar(null)} />
    </>
  );
}
