import Link from 'next/link';
import { hrefSeccion } from '../../../../../lib/editor/secciones';
import {
  duracionDe,
  enFrase,
  fechaHoraReporte,
  mesVecino,
  textoDuracion,
  textoHoras,
  textoMes,
  textoSenal,
  totales,
  tuvoCortes,
  type FilaReporte,
} from '../../../../../lib/reportes-reglas';
import { Caja } from '../../../../componentes/CajaInfo';
import { Chip } from '../../../../componentes/Chip';
import { Icono } from '../../../../componentes/Icono';
import { CabezaSeccion } from '../CabezaSeccion';
import { Datos } from './Datos';
import { FlechasMes } from './FlechasMes';

export const TEXTO_REPORTES = 'Cada transmisión deja un registro: la app lo arma durante el en vivo y lo sube al terminar.';
export const TEXTO_MES_VACIO = 'No hay reportes este mes. Cada transmisión hecha con la app deja uno al terminar.';

export function ListaReportes({ slug, mes, tope, filas, error }: { slug: string; mes: string; tope: string; filas: FilaReporte[]; error: string | null }) {
  const base = hrefSeccion(slug, 'reportes');
  const t = totales(filas);
  const nombreMes = textoMes(mes);
  return (
    <>
      <CabezaSeccion titulo="Reportes" texto={TEXTO_REPORTES} />
      <div className="sem-barra">
        <FlechasMes anterior={`${base}?mes=${mesVecino(mes, -1)}`} siguiente={mes >= tope ? null : `${base}?mes=${mesVecino(mes, 1)}`} />
        <h2 id="rep-mes" className="sem-rango rep-mes">
          {nombreMes}
        </h2>
      </div>
      {error !== null ? (
        <Caja tono="error" rol="alert">
          {error}
        </Caja>
      ) : filas.length === 0 ? (
        <p className="sem-vacia pv-vacio">{TEXTO_MES_VACIO}</p>
      ) : (
        <>
          <Datos
            datos={[
              { titulo: 'Transmisiones', valor: String(t.cuantas) },
              { titulo: 'Horas en vivo', valor: textoHoras(t.segundos) },
              { titulo: 'Promedio de duración', valor: textoDuracion(t.promedioSeg) },
              { titulo: 'Con cortes', valor: String(t.conCortes) },
            ]}
          />
          <div className="pv-tarjeta pv-tarjeta--0">
            {/* Los roles van a mano: en el celular la tabla se dibuja como tarjetas y sin ellos deja de ser tabla. */}
            <table className="rep-tabla" role="table">
              <caption className="pv-solo-lectores">{`Reportes de ${enFrase(nombreMes)}`}</caption>
              <thead role="rowgroup">
                <tr role="row">
                  {['Fecha', 'Transmisión', 'Duración', 'Señal', 'Transmitió'].map((c) => (
                    <th key={c} role="columnheader" scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup">
                {filas.map((f) => (
                  <tr key={f.id} role="row">
                    <td role="cell" className="rep-fecha">
                      {fechaHoraReporte(f.empezo)}
                    </td>
                    <th role="rowheader" scope="row">
                      <Link href={`${base}/${encodeURIComponent(f.id)}`} className="rep-abrir">
                        {f.tipoNombre}
                      </Link>
                    </th>
                    <td role="cell" data-etiqueta="Duración" className="rep-numero">
                      {textoDuracion(duracionDe(f))}
                    </td>
                    <td role="cell" data-etiqueta="Señal">
                      {tuvoCortes(f.resumen) ? <Chip tono="ambar">{textoSenal(f.resumen)}</Chip> : textoSenal(f.resumen)}
                    </td>
                    <td role="cell" data-etiqueta="Transmitió" className="rep-quien">
                      <span>{f.transmitio ?? '—'}</span>
                      <Icono nombre="chevr" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
