'use client';
// F4 · Pantallas (tablero W-pantallas): el estilo de todas y la grilla con la miniatura real de cada una, si
// está personalizada o como viene, y el botón para editarla.
import {
  conEstiloPantallas,
  FAMILIA_LETRA_FRASE,
  OPCIONES_LETRA_FRASE,
  OPCIONES_ISOTIPO,
  VISTAS_PANTALLA,
  type ClaveEstilo,
} from '../../../../../lib/editor/pantallas';
import { FAMILIA_TIPOGRAFIA, OPCIONES_TIPOGRAFIA } from '../../../../../lib/editor/rotulos';
import { Boton } from '../../../../componentes/Boton';
import { CajaRevisar } from '../../../../componentes/CajaRevisar';
import { Chip } from '../../../../componentes/Chip';
import { Grupo } from '../../../../componentes/Grupo';
import { Segmentado } from '../../../../componentes/Segmentado';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador } from '../ProveedorBorrador';
import { MiniaturaPantalla } from './MiniaturaPantalla';
import { RadiosLetra } from './RadiosLetra';

export const TEXTO_PANTALLAS =
  'Las 8 pantallas completas y la cámara, como salen en OBS y en la app. Toca «Editar» para cambiar fondo, foto y textos.';
export const ALCANCE_ESTILO =
  'La letra del título cambia Inicio, Portada, Evento, Gracias, Avisos y Horarios; la de los textos, la frase de Inicio, Portada, Evento y Gracias; el tamaño del isotipo, las que lo llevan arriba a la izquierda (Inicio, Portada, Evento y Gracias). Producción y la Cámara no cambian. Cada pantalla puede tener su propia letra y tamaño en su editor.';
/** Cómo está una pantalla que nadie cambió. */
export const textoSinCambios = (vista: string) => (vista === 'envivo' ? 'Con la capa de rótulos' : vista === 'horarios' ? 'Con tus horarios' : 'Como viene');
/** Las tarjetas, en el orden del diseño. Horarios no se personaliza: «Editar» lleva a Horarios y redes. */
const HORARIOS = { vista: 'horarios', nombre: 'Horarios', descripcion: 'La lista de horarios y las redes. Sale de «Horarios y redes».' };
const TARJETAS = VISTAS_PANTALLA.flatMap((v) => (v.vista === 'avisos' ? [v, HORARIOS] : [v]));

const objeto = (v: unknown): Record<string, unknown> => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function SeccionPantallas() {
  const { datos, borrador, estados, cambiar } = useBorrador();
  const pantallas = objeto(borrador.pantallas);
  const estilo = objeto(borrador.estiloPantallas);
  const valorEstilo = (clave: ClaveEstilo, siempre: string) => (typeof estilo[clave] === 'string' ? (estilo[clave] as string) : siempre);
  const ponerEstilo = (clave: ClaveEstilo) => (v: string) => cambiar('estiloPantallas', conEstiloPantallas(borrador.estiloPantallas, clave, v));
  return (
    <>
      <CabezaSeccion titulo="Pantallas" texto={TEXTO_PANTALLAS} />
      <CajaRevisar problemas={estados.pantallas.avisos} />
      <Grupo id="pv-estilo-pantallas" titulo="Estilo de todas las pantallas" className="pv-estilo-pantallas">
        <div className="pv-estilo-pantallas-campos">
          <RadiosLetra
            etiqueta="Letra del título"
            nombre="pantallas-letra-titulo"
            opciones={OPCIONES_TIPOGRAFIA}
            familias={FAMILIA_TIPOGRAFIA}
            valor={valorEstilo('letraTitulo', 'montserrat')}
            onCambiar={ponerEstilo('letraTitulo')}
          />
          <RadiosLetra
            etiqueta="Letra de los textos"
            nombre="pantallas-letra-frase"
            opciones={OPCIONES_LETRA_FRASE}
            familias={FAMILIA_LETRA_FRASE}
            valor={valorEstilo('letraFrase', 'vibes')}
            onCambiar={ponerEstilo('letraFrase')}
          />
          <Segmentado etiqueta="Tamaño del isotipo" opciones={OPCIONES_ISOTIPO} valor={valorEstilo('logo', 'normal')} onCambiar={ponerEstilo('logo')} />
        </div>
        <p className="pv-campo-ayuda pv-estilo-alcance">{ALCANCE_ESTILO}</p>
      </Grupo>
      <div className="pv-pantallas-grilla">
        {TARJETAS.map((v) => {
          const personalizada = v.vista !== 'horarios' && objeto(pantallas[v.vista]).modo === 'personalizada';
          return (
            <article key={v.vista} className="pv-pantalla-tarjeta" title={v.descripcion}>
              <div className={v.vista === 'envivo' ? 'pv-pantalla-marco pv-pantalla-marco--envivo' : 'pv-pantalla-marco'}>
                <MiniaturaPantalla vista={v.vista} />
              </div>
              <div className="pv-pantalla-fila">
                <div className="pv-pantalla-textos">
                  <h2 className="pv-pantalla-nombre">{v.nombre}</h2>
                  {personalizada ? <Chip tono="azul">Personalizada</Chip> : <span className="pv-pantalla-estado">{textoSinCambios(v.vista)}</span>}
                  <span className="pv-pantalla-descripcion pv-solo-lectores">{v.descripcion}</span>
                </div>
                <Boton variante="secundario" compacto href={`/editor/p/${datos.slug}/${v.vista === 'horarios' ? 'horarios-y-redes' : `pantallas/${v.vista}`}`} aria-label={`Editar ${v.nombre}`}>
                  Editar
                </Boton>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
