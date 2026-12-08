'use client';
import { useState } from 'react';
import { hrefSeccion } from '../../../../../../lib/editor/secciones';
import { fechaLarga } from '../../../../../../lib/fecha';
import {
  detalleSuceso,
  duracionDe,
  fechaHoraReporte,
  fraseSuceso,
  grupoDe,
  horaConSegundos,
  horaCorta,
  mesDe,
  notaSenal,
  rangoHoras,
  textoBateria,
  textoDuracion,
  textoMedida,
  textoRotulos,
  textoSenal,
  type DetalleReporte as Reporte,
  type GrupoSuceso,
  type TipoSucesoWeb,
} from '../../../../../../lib/reportes-reglas';
import { Boton } from '../../../../../componentes/Boton';
import { Caja } from '../../../../../componentes/CajaInfo';
import { Icono, type NombreIcono } from '../../../../../componentes/Icono';
import { CabezaSeccion } from '../../CabezaSeccion';
import { useBorrador } from '../../ProveedorBorrador';
import { Datos } from '../Datos';
import { BorrarReporte } from './BorrarReporte';

export const TEXTO_INCOMPLETO = 'La app se cerró antes de terminar: puede faltar lo último y la duración puede ser menor que la real.';
export const TEXTO_RECORTADO = 'Se anotó solo el comienzo.';

type Filtro = GrupoSuceso | 'todo';
const FILTROS: readonly { id: Filtro; texto: string }[] = [
  { id: 'todo', texto: 'Todo' },
  { id: 'escenas', texto: 'Escenas' },
  { id: 'rotulos', texto: 'Rótulos' },
  { id: 'titulos', texto: 'Títulos' },
  { id: 'senal', texto: 'Señal' },
  { id: 'app', texto: 'App' },
];

const ICONOS: Record<TipoSucesoWeb, NombreIcono> = {
  empezo: 'play',
  escena: 'video',
  rotulo: 'caption',
  titulo: 'banner',
  transmision: 'layers',
  corte: 'wifioff',
  facebook: 'facebook',
  youtube: 'youtube',
  calor: 'alert',
  bateria: 'battery',
  microfono: 'mic',
  termino: 'stop',
};

export function DetalleReporte({ slug, reporte: r }: { slug: string; reporte: Reporte }) {
  const { datos, borrador } = useBorrador();
  const [filtro, setFiltro] = useState<Filtro>('todo');
  const parroquia = (typeof borrador.nombre === 'string' && borrador.nombre.trim()) || datos.nombreParroquia;
  const base = hrefSeccion(slug, 'reportes');
  const mes = mesDe(r.empezo);
  const lista = mes === null ? base : `${base}?mes=${mes}`;
  const dia = fechaLarga(r.empezo);
  const cuando = `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${horaCorta(r.empezo)}`;
  const { resumen, sucesos } = r;
  const { cargo } = resumen.bateria;
  const entra = (f: Filtro, tipo: TipoSucesoWeb) => f === 'todo' || grupoDe(tipo) === f;
  const cuantosDe = (f: Filtro) => sucesos.filter((s) => entra(f, s.tipo)).length;
  const horas = rangoHoras(r.empezo, r.termino);

  return (
    <div className="rep-detalle">
      {/* Solo en papel: de qué parroquia es. */}
      <p className="rep-impreso">{`${parroquia} · Reporte de transmisión`}</p>
      <CabezaSeccion
        migas={[{ texto: 'Reportes', href: lista }, { texto: fechaHoraReporte(r.empezo) }]}
        titulo={r.tipoNombre}
        texto={`${cuando}${r.transmitio === null ? '' : ` · transmitió ${r.transmitio}`}`}
        acciones={
          <>
            <BorrarReporte slug={slug} id={r.id} volver={lista} />
            <Boton variante="secundario" onClick={() => window.print()}>
              Imprimir o guardar PDF
            </Boton>
          </>
        }
      />
      {!r.completo && <Caja tono="aviso">{TEXTO_INCOMPLETO}</Caja>}
      {resumen.recortado && <Caja tono="aviso">{TEXTO_RECORTADO}</Caja>}
      <Datos
        datos={[
          { titulo: 'Duración', valor: textoDuracion(duracionDe(r)), nota: horas },
          { titulo: 'Rótulos', valor: textoRotulos(resumen) },
          { titulo: 'Señal', valor: textoSenal(resumen), nota: notaSenal(resumen) },
          { titulo: 'Batería', valor: textoBateria(resumen), nota: cargo === null ? null : cargo ? 'estuvo cargando' : 'sin cargar' },
          { titulo: 'Temperatura', valor: textoMedida(resumen.tempMax, '°C'), nota: resumen.tempMax === null ? null : 'la más alta' },
          {
            titulo: 'Internet',
            valor: textoMedida(resumen.mbps.promedio, 'Mbps'),
            nota: resumen.mbps.minimo === null ? null : `mínimo ${textoMedida(resumen.mbps.minimo, 'Mbps')}`,
          },
        ]}
      />
      <section className="pv-tarjeta rep-sucesos" aria-labelledby="rep-sucesos-titulo">
        <div>
          <h2 id="rep-sucesos-titulo" className="rep-sucesos-titulo">
            Lo que pasó
          </h2>
          <p className="rep-nota">
            {sucesos.length === 0 ? 'No quedó nada anotado.' : `${sucesos.length} ${sucesos.length === 1 ? 'suceso' : 'sucesos'} · ${horas}, hora de El Salvador`}
          </p>
        </div>
        {sucesos.length > 0 && (
          <>
            <div role="group" aria-label="Filtrar lo que pasó" className="pv-segmentado-fila rep-filtros">
              {FILTROS.map((f) => (
                <button key={f.id} type="button" className="pv-segmento" aria-pressed={f.id === filtro} onClick={() => setFiltro(f.id)}>
                  {`${f.texto} · ${cuantosDe(f.id)}`}
                </button>
              ))}
            </div>
            {cuantosDe(filtro) === 0 && <p className="rep-nota rep-ninguno">No pasó nada de esto.</p>}
            <ol className="rep-lista">
              {sucesos.map((s, i) => {
                const detalle = detalleSuceso(s);
                return (
                  // El filtro oculta con una clase: al imprimir sale el reporte entero.
                  <li key={i} className={entra(filtro, s.tipo) ? 'rep-suceso' : 'rep-suceso rep-suceso--oculto'}>
                    <time dateTime={s.t} className="rep-hora">
                      {horaConSegundos(s.t)}
                    </time>
                    <span className={s.tipo === 'corte' ? 'rep-icono rep-icono--corte' : 'rep-icono'}>
                      <Icono nombre={ICONOS[s.tipo]} />
                    </span>
                    <span className="rep-que">
                      <b>{fraseSuceso(s)}</b>
                      {detalle !== null && <span className="rep-nota">{detalle}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
