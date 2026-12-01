'use client';
// F1 · Resumen (W-resumen): cuántas secciones están listas y lo primero que falta, lo que se transmite hoy,
// el Inicio del borrador, una fila por sección y los links para OBS. Toda la fila lleva a su sección.
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { hrefSeccion, SECCIONES, usaBorrador, type IdSeccionBorrador, type Seccion } from '../../../../lib/editor/secciones';
import { LINKS_OBS } from '../../../../lib/editor/links-obs';
import type { EstadoSeccion } from '../../../../lib/editor/estados';
import { formatearDiaMes, hoyIso, publicadaCuando } from '../../../../lib/fecha';
import { SEMANA, type ItemSemana } from '../../../../lib/semana';
import { Boton } from '../../../componentes/Boton';
import { Grupo } from '../../../componentes/Grupo';
import { Icono } from '../../../componentes/Icono';
import { TEXTO_ESTADO } from '../../../componentes/PuntoEstado';
import { CabezaSeccion } from './CabezaSeccion';
import { DialogoVersionPublicada } from './DialogoVersionPublicada';
import { LinksObs } from './LinksObs';
import { MiniaturaPantalla } from './pantallas/MiniaturaPantalla';
import { useBorrador } from './ProveedorBorrador';
import { usarSemana } from './semana/usarSemana';

export { LINKS_OBS } from '../../../../lib/editor/links-obs';
export const NOTA_LINKS =
  'Pega estos links en OBS como «Fuente de navegador». La app los usa sola. Se pegan una vez: cuando publicas, OBS se actualiza solo en uno o dos minutos.';

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const pendiente = (e: EstadoSeccion) => e.estado === 'falta' || e.estado === 'revisar';

/** «09:00» → «9:00» y «a. m.». */
export function horaDoce(hora: string): { hora: string; parte: string } {
  const [h, m] = hora.split(':');
  const n = Number(h);
  return { hora: `${n % 12 || 12}:${m}`, parte: n < 12 ? 'a. m.' : 'p. m.' };
}

/** La frase de una fila: la del estado; Títulos en cámara no trae una, se cuenta lo cargado. */
function fraseDe(id: IdSeccionBorrador, e: EstadoSeccion, borrador: Record<string, unknown>): string {
  if (e.frase || id !== 'titulos') return e.frase;
  const k = Array.isArray(borrador.titulosCamara) ? borrador.titulosCamara.length : 0;
  return k === 0 ? 'Sin títulos todavía.' : k === 1 ? '1 título.' : `${k} títulos.`;
}

function EstadoFila({ e }: { e: EstadoSeccion }) {
  if (e.estado === 'listo') {
    return (
      <span className="pv-resumen-estado pv-resumen-estado--listo">
        <Icono nombre="check" grosor={2.5} />
        <span className="pv-solo-lectores">{TEXTO_ESTADO.listo}</span>
      </span>
    );
  }
  return <span className={`pv-resumen-estado pv-resumen-estado--${e.estado}`}>{TEXTO_ESTADO[e.estado]}</span>;
}

/** «Hoy»: las transmisiones de hoy, leídas igual que en la sección Semana. */
function TarjetaHoy() {
  const { datos: editor } = useBorrador();
  const [hoy] = useState(hoyIso);
  const lunes = SEMANA.lunesDe(hoy);
  const semana = usarSemana(editor.slug, lunes);
  const disponibles = useMemo(
    () =>
      SEMANA.tiposDisponibles(
        editor.tiposComunes.map((t) => ({ ...t, nombre: t.nombrePanel || t.nombre })),
        editor.publicada?.config?.tipos,
      ),
    [editor.tiposComunes, editor.publicada],
  );
  const items: ItemSemana[] = useMemo(
    () =>
      semana.datos
        ? SEMANA.armarSemana({ lunes, fijas: semana.datos.fijas, series: semana.datos.series, transmisiones: semana.datos.transmisiones }).filter(
            (it) => it.fecha === hoy,
          )
        : [],
    [semana.datos, lunes, hoy],
  );
  const dia = DIAS[SEMANA.diaSemana(hoy) - 1];
  return (
    <Grupo
      id="pv-resumen-hoy"
      className="pv-resumen-hoy"
      titulo={`Hoy · ${dia} ${formatearDiaMes(`${hoy}T18:00:00Z`)}`}
      accion={
        <Boton variante="fantasma" compacto href={hrefSeccion(editor.slug, 'semana')}>
          Ver la semana
          <Icono nombre="arrowr" tamano={14} />
        </Boton>
      }
    >
      {items.length > 0 ? (
        <ul className="pv-filas">
          {items.map((it) => {
            const tipo = SEMANA.tipoDeClave(disponibles, it.tipo);
            const h = horaDoce(it.hora);
            const faltan = SEMANA.contarFaltas(tipo, it.datos);
            return (
              <li key={it.clave} className="pv-fila pv-resumen-hoy-fila">
                <span className="pv-hora">
                  {h.hora}
                  <small> {h.parte}</small>
                </span>
                <span className="pv-fila-textos">
                  <span className="pv-fila-titulo">{it.serie ? `${it.serie.nombre} · día ${it.serie.dia}` : (tipo?.nombre ?? it.tipo)}</span>
                  <span className="pv-fila-texto">{SEMANA.textoOrigen(it)}</span>
                </span>
                <span className={!it.saltada && faltan !== 0 ? 'pv-resumen-estado pv-resumen-estado--falta' : 'pv-resumen-estado'}>
                  {it.saltada ? 'Saltada esta semana' : SEMANA.textoEstado(faltan)}
                </span>
              </li>
            );
          })}
        </ul>
      ) : semana.error ? (
        <p className="pv-resumen-nada" role="alert">
          {semana.error}
        </p>
      ) : (
        <p className="pv-resumen-nada">{semana.datos ? 'Hoy no hay transmisiones.' : 'Leyendo la semana…'}</p>
      )}
    </Grupo>
  );
}

export function SeccionResumen() {
  const { borrador, datos, estados, cambios } = useBorrador();
  const nombre = (typeof borrador.nombre === 'string' && borrador.nombre.trim()) || datos.nombreParroquia;
  const lugar = typeof borrador.lugar === 'string' ? borrador.lugar.trim() : '';
  const [verVersion, setVerVersion] = useState(false);
  const filas = SECCIONES.filter((s): s is Seccion & { id: IdSeccionBorrador } => s.conPunto && s.id !== 'resumen' && usaBorrador(s.id)).map((s) => ({
    s,
    e: estados[s.id],
  }));
  const listas = filas.filter((f) => !pendiente(f.e)).length;
  const primero = filas.find((f) => f.e.estado === 'falta') ?? filas.find((f) => f.e.estado === 'revisar');
  const problema = primero && (primero.e.errores[0] ?? primero.e.avisos[0]);
  const destino = problema?.seccion ?? primero?.s.id;
  const sinPublicar = cambios.length;
  const version = datos.publicada && datos.versiones.find((v) => v.numero === datos.publicada!.numero);

  return (
    <>
      <CabezaSeccion
        titulo={nombre}
        texto={
          <>
            {lugar && <>{lugar} · </>}
            <span className="pv-mono">/{datos.slug}</span>
            {' · '}
            {datos.publicada ? `versión ${datos.publicada.numero} ${version ? publicadaCuando(version.fecha) : 'publicada'}` : 'todavía sin publicar'}
          </>
        }
        acciones={
          datos.publicada && (
            <Boton variante="secundario" onClick={() => setVerVersion(true)}>
              <Icono nombre="eye" />
              Ver la versión publicada
            </Boton>
          )
        }
      />
      <div className="pv-resumen-arriba">
        <div className="pv-resumen-columna">
          <section className="pv-grupo" aria-labelledby="pv-resumen-avance">
            <div className="pv-resumen-avance">
              <h2 id="pv-resumen-avance" className="pv-resumen-avance-titulo">
                {listas} de {filas.length} secciones listas
              </h2>
              <span className="pv-segmentos" role="progressbar" aria-label="Secciones listas" aria-valuemin={0} aria-valuemax={filas.length} aria-valuenow={listas}>
                {filas.map((f, i) => (
                  <i key={f.s.id} className={i < listas ? undefined : 'pv-segmento--falta'} />
                ))}
              </span>
            </div>
            <div className="pv-resumen-pendiente">
              <span className={primero ? 'pv-resumen-pendiente-icono' : 'pv-resumen-pendiente-icono pv-resumen-pendiente-icono--listo'}>
                <Icono nombre={primero ? primero.s.icono : 'check'} />
              </span>
              <span className="pv-resumen-pendiente-textos">
                <b>{primero ? (problema?.titulo ?? `${primero.s.texto}: ${TEXTO_ESTADO[primero.e.estado].toLowerCase()}`) : 'No falta nada'}</b>
                <span>{primero ? problema?.detalle || fraseDe(primero.s.id, primero.e, borrador) : 'Puedes cambiar cualquier parte cuando quieras.'}</span>
              </span>
              {primero && destino && (
                <Boton compacto href={hrefSeccion(datos.slug, destino)}>
                  Ir a {SECCIONES.find((x) => x.id === destino)?.texto}
                </Boton>
              )}
            </div>
          </section>
          <TarjetaHoy />
        </div>
        <aside className="pv-resumen-inicio" aria-label="Así se ve el Inicio">
          <div className="pv-resumen-inicio-cabeza">
            <span className="pv-ceja">Así se ve el Inicio</span>
            <span>Borrador</span>
          </div>
          <div className="pv-resumen-pantalla">
            <MiniaturaPantalla vista="inicio" />
          </div>
          {datos.publicada && sinPublicar > 0 && (
            <p className="pv-resumen-inicio-nota">
              {sinPublicar === 1 ? 'Incluye el cambio que todavía no publicaste.' : `Incluye los ${sinPublicar} cambios que todavía no publicaste.`}
            </p>
          )}
        </aside>
      </div>
      <Grupo id="pv-resumen-secciones" titulo="Secciones" texto="Toca una sección para completarla.">
        <ul className="pv-resumen-grilla" aria-label="Secciones de la configuración">
          {filas.map(({ s, e }) => (
            <li key={s.id} className="pv-resumen-tarjeta">
              <Icono nombre={s.icono} clase="pv-resumen-fila-icono" />
              <Link href={hrefSeccion(datos.slug, s.id)} className="pv-resumen-titulo">
                {s.texto}
              </Link>
              <span className="pv-resumen-frase">{fraseDe(s.id, e, borrador)}</span>
              <EstadoFila e={e} />
              <Icono nombre="chevr" clase="pv-resumen-fila-icono" />
            </li>
          ))}
        </ul>
      </Grupo>
      <LinksObs slug={datos.slug} links={LINKS_OBS} titulo="Links para OBS y la app" nota={NOTA_LINKS} idTitulo="pv-resumen-links-titulo" />
      {datos.publicada && (
        <DialogoVersionPublicada
          abierto={verVersion}
          onCerrar={() => setVerVersion(false)}
          slug={datos.slug}
          numero={datos.publicada.numero}
          config={datos.publicada.config}
          urls={datos.publicada.urls}
        />
      )}
    </>
  );
}
