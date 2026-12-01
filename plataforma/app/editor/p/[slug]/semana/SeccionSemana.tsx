'use client';
// «Semana» (etapa 3b). Fuera del borrador: cada cambio se guarda al momento con
// POST /editor/api/[slug]/semana y la app lo baja. Los tipos que se ofrecen son los publicados
// (Decisión 8): es lo que el panel de la app va a tener.
import { useMemo, useState } from 'react';
import { Boton } from '../../../../componentes/Boton';
import { Caja, CajaInfo } from '../../../../componentes/CajaInfo';
import { Dialogo } from '../../../../componentes/Dialogo';
import { Icono, type NombreIcono } from '../../../../componentes/Icono';
import { useEnvio } from '../../../../componentes/useEnvio';
import { hoyIso } from '../../../../../lib/fecha';
import {
  AVISO_TIPO_EDITOR,
  cambiadoDesdeApp,
  diaCorto,
  etiquetaAccion,
  horaDoce,
  nombreDia,
  ORIGENES,
  rangoSemana,
  textoConteo,
  textoFaltas,
  tituloItem,
} from '../../../../../lib/editor/semana-textos';
import type { OperacionSemana } from '../../../../../lib/semana-editor';
import { SEMANA, type ItemSemana, type Origen, type TipoCampos } from '../../../../../lib/semana';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador } from '../ProveedorBorrador';
import { BotonAgregar, type Agregar } from './BotonAgregar';
import { DialogoDia } from './DialogoDia';
import { DialogoFija } from './DialogoFija';
import { DialogoSerie } from './DialogoSerie';
import { DialogoUnica } from './DialogoUnica';
import { MENSAJE_SIN_CONEXION, usarSemana } from './usarSemana';

export const TEXTO_SEMANA = 'Lo que la app propone transmitir cada día, con su título en Facebook. Se guarda al momento.';
export const TEXTO_SEMANA_VACIA = 'Todavía no hay transmisiones esta semana. Empieza con una fija, como la misa del domingo.';

/** Los tipos que se ofrecen: los publicados, o los comunes si no hay nada publicado (Decisión 8). */
export function usarTiposDisponibles(): TipoCampos[] {
  const { datos } = useBorrador();
  return useMemo(
    () =>
      SEMANA.tiposDisponibles(
        datos.tiposComunes.map((t) => ({ ...t, nombre: t.nombrePanel || t.nombre })),
        datos.publicada?.config?.tipos,
      ),
    [datos.tiposComunes, datos.publicada],
  );
}

/** El envío de una operación: `null` si salió bien, o el mensaje del servidor. */
export function usarOperar(operar: (op: OperacionSemana) => Promise<{ error?: string }>) {
  const envio = useEnvio();
  const [anuncio, setAnuncio] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hacer = async (op: OperacionSemana, alTerminar?: () => void): Promise<string | undefined> => {
    const r = await envio.enviar(() => operar(op));
    if (r.tipo === 'ocupado') return undefined;
    const mensaje = r.tipo === 'fallo' ? MENSAJE_SIN_CONEXION : r.valor.error;
    if (mensaje) {
      setError(mensaje);
      setAnuncio(null);
      return mensaje;
    }
    setError(null);
    setAnuncio('Guardado.');
    alTerminar?.();
    return undefined;
  };
  return { ocupado: envio.ocupado, anuncio, error, hacer };
}

const ICONO_ORIGEN: Record<Origen, NombreIcono> = { fija: 'refresh', serie: 'layers', unica: 'calendar' };

export function SeccionSemana() {
  const { datos: editor } = useBorrador();
  const [hoy] = useState(hoyIso);
  const [lunes, setLunes] = useState(() => SEMANA.lunesDe(hoy));
  const semana = usarSemana(editor.slug, lunes);
  const disponibles = usarTiposDisponibles();
  const { ocupado, anuncio, error, hacer } = usarOperar(semana.operar);
  const [abierto, setAbierto] = useState<Agregar | null>(null);
  const [dia, setDia] = useState<ItemSemana | null>(null);
  const [borrar, setBorrar] = useState<ItemSemana | null>(null);

  const items = useMemo(
    () =>
      semana.datos
        ? SEMANA.armarSemana({ lunes, fijas: semana.datos.fijas, series: semana.datos.series, transmisiones: semana.datos.transmisiones })
        : [],
    [semana.datos, lunes],
  );
  const fechas = Array.from({ length: 7 }, (_, i) => SEMANA.sumarDias(lunes, i));
  const nombreTipo = (clave: string) => SEMANA.tipoDeClave(disponibles, clave)?.nombre ?? clave;
  const cerrar = () => setAbierto(null);

  const activas = items.filter((it) => !it.saltada).length;

  /** Debajo del título: lo que haya que avisar, el tipo de la serie, el título propio en Facebook y el cambio de la app. */
  const segundaLinea = (it: ItemSemana, tipo: TipoCampos | null, nombre: string) => {
    const desdeApp = cambiadoDesdeApp(it);
    const enFacebook = SEMANA.leerCampo(it.datos, 'facebook.titulo').trim();
    const tipoDeSerie = it.serie && !it.serie.nombre.toLowerCase().includes(nombre.toLowerCase()) ? nombre : null;
    return (
      <>
        {!tipo && <span className="sem-aviso">{AVISO_TIPO_EDITOR}</span>}
        {tipoDeSerie && <span className="sem-tx-sub">{tipoDeSerie}</span>}
        {enFacebook && (
          <span className="sem-tx-sub">
            <Icono nombre="facebook" tamano={12} />
            <span className="pv-solo-lectores">Título en Facebook: </span>«{enFacebook}»
          </span>
        )}
        {desdeApp && <span className="sem-tx-sub">{desdeApp}</span>}
      </>
    );
  };

  return (
    <>
      <CabezaSeccion
        titulo="Transmisiones de la semana"
        texto={TEXTO_SEMANA}
        acciones={
          <>
            <Boton variante="secundario" href={`/editor/p/${encodeURIComponent(editor.slug)}/semana/fijas`}>
              Administrar fijas
            </Boton>
            <BotonAgregar onElegir={setAbierto} />
          </>
        }
      />

      <div className="sem-barra">
        <Boton variante="secundario" compacto className="pv-boton-icono" aria-label="Semana anterior" onClick={() => setLunes(SEMANA.sumarDias(lunes, -7))}>
          <Icono nombre="arrowl" />
        </Boton>
        <Boton variante="secundario" compacto className="pv-boton-icono" aria-label="Semana siguiente" onClick={() => setLunes(SEMANA.sumarDias(lunes, 7))}>
          <Icono nombre="arrowr" />
        </Boton>
        <span className="sem-rango">{rangoSemana(lunes)}</span>
        <span className="sem-conteo">
          <span role="status" className="sem-anuncio">
            {anuncio ?? ''}
          </span>
          {semana.datos && <span>{textoConteo(activas)}</span>}
        </span>
      </div>

      {(error || semana.error) && (
        <Caja tono="error" rol="alert">
          {error ?? semana.error}
        </Caja>
      )}

      {semana.datos && items.length === 0 && <p className="sem-vacia pv-vacio">{TEXTO_SEMANA_VACIA}</p>}

      <div className="sem-lista" aria-busy={semana.cargando || undefined}>
        {fechas.map((f) => {
          const delDia = items.filter((it) => it.fecha === f);
          return (
            <section key={f} className={f === hoy ? 'sem-dia sem-dia--hoy' : 'sem-dia'} aria-labelledby={`sem-dia-${f}`}>
              <h2 id={`sem-dia-${f}`} className="sem-dia-titulo" aria-current={f === hoy ? 'date' : undefined}>
                <span className="sem-dia-nombre">{nombreDia(f)} </span>
                <span className="sem-dia-fecha">
                  {diaCorto(f)}
                  {f === hoy && <span aria-hidden="true"> · hoy</span>}
                </span>
                {f === hoy && <span className="pv-solo-lectores"> (hoy)</span>}
              </h2>
              <div className="sem-dia-lista">
                {delDia.length === 0 && <p className="sem-tx sem-sin">Sin transmisiones</p>}
                {delDia.map((it) => {
                  const tipo = SEMANA.tipoDeClave(disponibles, it.tipo);
                  const nombre = nombreTipo(it.tipo);
                  const faltan = SEMANA.contarFaltas(tipo, it.datos);
                  const h = horaDoce(it.hora);
                  return (
                    <div key={it.clave} className={it.saltada ? 'sem-tx sem-tx--saltada' : 'sem-tx'}>
                      <span className="sem-hora">
                        {h.hora}
                        <small> {h.periodo}</small>
                      </span>
                      <div className="sem-tx-textos">
                        <span className="sem-tx-titulo">{tituloItem(it, nombre)}</span>
                        {segundaLinea(it, tipo, nombre)}
                      </div>
                      {it.saltada ? (
                        <span className="sem-tx-saltada">saltada esta semana</span>
                      ) : (
                        <span className={faltan === 0 ? 'sem-estado sem-estado--listo' : 'sem-estado sem-estado--falta'}>
                          {faltan === 0 && <Icono nombre="check" tamano={14} grosor={2.5} />}
                          {textoFaltas(faltan)}
                        </span>
                      )}
                      <span className="sem-origen">
                        <Icono nombre={ICONO_ORIGEN[it.origen]} tamano={14} />
                        <span aria-hidden="true">{ORIGENES[it.origen]}</span>
                        <span className="pv-solo-lectores">{SEMANA.textoOrigen(it)}</span>
                      </span>
                      {it.saltada ? (
                        <Boton
                          variante="fantasma"
                          compacto
                          ocupado={ocupado}
                          aria-label={etiquetaAccion('Volver a ponerla', it, nombre)}
                          onClick={() => void hacer({ op: 'restaurar-dia', clave: it.clave } as unknown as OperacionSemana)}
                        >
                          Volver a ponerla
                        </Boton>
                      ) : (
                        <Boton variante="fantasma" compacto className="pv-boton-icono" aria-label={etiquetaAccion('Editar', it, nombre)} onClick={() => setDia(it)}>
                          <Icono nombre="edit" />
                        </Boton>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <CajaInfo>No hace falta publicar. Los tipos propios aparecen aquí cuando se publican.</CajaInfo>

      <DialogoFija
        abierto={abierto === 'fija'}
        inicial={null}
        disponibles={disponibles}
        ocupado={ocupado}
        onCerrar={cerrar}
        onGuardar={(op) => hacer(op, cerrar)}
      />
      <DialogoSerie
        abierto={abierto === 'serie'}
        inicial={null}
        disponibles={disponibles}
        ocupado={ocupado}
        onCerrar={cerrar}
        onGuardar={(op) => hacer(op, cerrar)}
      />
      <DialogoUnica
        abierto={abierto === 'unica'}
        fechaInicial={lunes}
        disponibles={disponibles}
        ocupado={ocupado}
        onCerrar={cerrar}
        onGuardar={(op) => hacer(op, cerrar)}
      />
      <DialogoDia
        item={dia}
        disponibles={disponibles}
        ocupado={ocupado}
        onCerrar={() => setDia(null)}
        onGuardar={(op) => hacer(op, () => setDia(null))}
        onSaltar={(it) =>
          hacer({ op: 'saltar-dia', clave: it.clave, hora: it.hora, tipo: it.tipo, datos: it.datos } as unknown as OperacionSemana, () => setDia(null))
        }
        onBorrar={(it) => {
          setDia(null);
          setBorrar(it);
        }}
      />
      <Dialogo abierto={borrar !== null} titulo="¿Borrar esta transmisión?" onCerrar={() => setBorrar(null)}>
        <p className="pv-dialogo-texto">La app deja de proponerla.</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" onClick={() => setBorrar(null)}>
            Cancelar
          </Boton>
          <Boton
            variante="peligro"
            ocupado={ocupado}
            onClick={() => borrar?.id && void hacer({ op: 'borrar-unica', id: borrar.id }, () => setBorrar(null))}
          >
            Borrar
          </Boton>
        </div>
      </Dialogo>
    </>
  );
}
