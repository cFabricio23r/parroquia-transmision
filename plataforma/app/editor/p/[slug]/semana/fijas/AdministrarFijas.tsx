'use client';
// «Administrar fijas» (etapa 3b, Decisión 15): una tabla de fijas (día y hora, tipo y título en Facebook,
// «Activa») y otra de series, con «Cambiar» y «Borrar». Se guarda al momento, como la sección.
import { useState } from 'react';
import { Boton } from '../../../../../componentes/Boton';
import { Caja, CajaInfo } from '../../../../../componentes/CajaInfo';
import { Dialogo } from '../../../../../componentes/Dialogo';
import { Icono } from '../../../../../componentes/Icono';
import { Interruptor } from '../../../../../componentes/Interruptor';
import { Tabla } from '../../../../../componentes/Tabla';
import { hoyIso } from '../../../../../../lib/fecha';
import { diaDeSerie, diasSerie, textoHora, tituloFacebook } from '../../../../../../lib/editor/semana-textos';
import { SEMANA, type FilaFija, type FilaSerie } from '../../../../../../lib/semana';
import { CabezaSeccion } from '../../CabezaSeccion';
import { useBorrador } from '../../ProveedorBorrador';
import { resumenDatos } from '../CamposTransmision';
import { DIAS_SEMANA, DialogoFija } from '../DialogoFija';
import { DialogoSerie } from '../DialogoSerie';
import { usarOperar, usarTiposDisponibles } from '../SeccionSemana';
import { usarSemana } from '../usarSemana';

export function AdministrarFijas() {
  const { datos: editor } = useBorrador();
  const [hoy] = useState(hoyIso);
  const lunes = SEMANA.lunesDe(hoy);
  const semana = usarSemana(editor.slug, lunes);
  const disponibles = usarTiposDisponibles();
  const { ocupado, anuncio, error, hacer } = usarOperar(semana.operar);
  const [fija, setFija] = useState<FilaFija | null>(null);
  const [nueva, setNueva] = useState(false);
  const [serie, setSerie] = useState<FilaSerie | null>(null);
  const [borrarFija, setBorrarFija] = useState<FilaFija | null>(null);
  const [borrarSerie, setBorrarSerie] = useState<FilaSerie | null>(null);
  const nombreTipo = (c: string) => SEMANA.tipoDeClave(disponibles, c)?.nombre ?? c;
  const fijas = semana.datos?.fijas ?? [];
  const series = semana.datos?.series ?? [];

  const apagadas = fijas.filter((f) => !f.activa);
  const enCurso = series.map((x) => ({ nombre: x.nombre, dia: diaDeSerie(x, hoy) })).find((x) => x.dia !== null);
  const cerrarFija = () => {
    setFija(null);
    setNueva(false);
  };

  return (
    <>
      <CabezaSeccion
        migas={[{ texto: 'Transmisiones de la semana', href: `/editor/p/${encodeURIComponent(editor.slug)}/semana` }, { texto: 'Administrar fijas' }]}
        titulo="Administrar fijas"
        texto="Las transmisiones que se repiten cada semana y las series de varios días."
        acciones={
          <Boton onClick={() => setNueva(true)}>
            <Icono nombre="plus" />
            Nueva fija
          </Boton>
        }
      />
      <p role="status" className="sem-anuncio">
        {anuncio ?? ''}
      </p>
      {(error || semana.error) && (
        <Caja tono="error" rol="alert">
          {error ?? semana.error}
        </Caja>
      )}

      <div className="sem-bloque">
        <h2 className="pv-subtitulo">Fijas</h2>
        {fijas.length === 0 ? (
          <p className="sem-sin">Todavía no hay fijas.</p>
        ) : (
          <Tabla
            etiqueta="Fijas"
            className="sem-tabla"
            columnas={[
              { titulo: 'día y hora', ancho: '220px' },
              { titulo: 'tipo y título en Facebook', ancho: 'minmax(0,1fr)' },
              { titulo: 'activa', ancho: '78px' },
              { titulo: '', ancho: '122px' },
            ]}
            filas={fijas.map((f) => {
              const dia = DIAS_SEMANA[f.dia_semana - 1];
              const nombre = `${dia} ${textoHora(f.hora)}, ${nombreTipo(f.tipo)}`;
              const resumen = resumenDatos(SEMANA.tipoDeClave(disponibles, f.tipo), f.datos ?? {});
              return {
                clave: f.id,
                celdas: [
                  <span key="dia">
                    <b>{dia}</b> <span className="sem-suave">·</span> {textoHora(f.hora)}
                  </span>,
                  <span key="tipo" className="sem-celda">
                    <b>{nombreTipo(f.tipo)}</b>
                    <span className="sem-celda-sub">«{tituloFacebook(f.datos, nombreTipo(f.tipo), editor.nombreParroquia)}»</span>
                    {resumen && <span className="sem-celda-sub">{resumen}</span>}
                  </span>,
                  <Interruptor
                    key="activa"
                    etiqueta={`Activa: ${nombre}`}
                    activo={f.activa}
                    onCambiar={(v) => void hacer({ op: 'cambiar-fija', id: f.id, dia_semana: f.dia_semana, hora: f.hora, tipo: f.tipo, datos: f.datos ?? {}, activa: v })}
                  />,
                  <span key="acciones" className="sem-acciones">
                    <Boton variante="fantasma" compacto aria-label={`Cambiar la fija del ${nombre}`} onClick={() => setFija(f)}>
                      Cambiar
                    </Boton>
                    <Boton variante="fantasma-peligro" compacto aria-label={`Borrar la fija del ${nombre}`} onClick={() => setBorrarFija(f)}>
                      Borrar
                    </Boton>
                  </span>,
                ],
              };
            })}
          />
        )}
        {apagadas.length === 1 && (
          <CajaInfo>
            «{nombreTipo(apagadas[0].tipo)}» del {DIAS_SEMANA[apagadas[0].dia_semana - 1].toLowerCase()}, {textoHora(apagadas[0].hora)}, está apagada: la app no la
            propone, pero no se borra.
          </CajaInfo>
        )}
        {apagadas.length > 1 && <CajaInfo>Las fijas apagadas no se borran: la app solo deja de proponerlas.</CajaInfo>}
        {fijas.length > 0 && <CajaInfo>Un cambio en una fija vale para los días que vienen y no toca los días ya editados.</CajaInfo>}
      </div>

      <div className="sem-bloque">
        <h2 className="pv-subtitulo">Series de días</h2>
        {series.length === 0 ? (
          <p className="sem-sin">Todavía no hay series.</p>
        ) : (
          <Tabla
            etiqueta="Series de días"
            className="sem-tabla"
            columnas={[
              { titulo: 'serie', ancho: 'minmax(0,1fr)' },
              { titulo: 'días', ancho: '218px' },
              { titulo: 'hora', ancho: '128px' },
              { titulo: 'tipo', ancho: '128px' },
              { titulo: '', ancho: '122px' },
            ]}
            filas={series.map((s) => ({
              clave: s.id,
              celdas: [
                <b key="nombre">{s.nombre}</b>,
                diasSerie(s),
                textoHora(s.hora),
                nombreTipo(s.tipo),
                <span key="acciones" className="sem-acciones">
                  <Boton variante="fantasma" compacto aria-label={`Cambiar la serie ${s.nombre}`} onClick={() => setSerie(s)}>
                    Cambiar
                  </Boton>
                  <Boton variante="fantasma-peligro" compacto aria-label={`Borrar la serie ${s.nombre}`} onClick={() => setBorrarSerie(s)}>
                    Borrar
                  </Boton>
                </span>,
              ],
            }))}
          />
        )}
        {enCurso && (
          <CajaInfo>
            Los días se cuentan solos: hoy es el día {enCurso.dia} de «{enCurso.nombre}».
          </CajaInfo>
        )}
      </div>

      <DialogoFija
        abierto={nueva || fija !== null}
        inicial={fija}
        disponibles={disponibles}
        ocupado={ocupado}
        onCerrar={cerrarFija}
        onGuardar={(op) => hacer(op, cerrarFija)}
      />
      <DialogoSerie
        abierto={serie !== null}
        inicial={serie}
        disponibles={disponibles}
        ocupado={ocupado}
        onCerrar={() => setSerie(null)}
        onGuardar={(op) => hacer(op, () => setSerie(null))}
      />
      <Dialogo abierto={borrarFija !== null} titulo="¿Borrar esta fija?" onCerrar={() => setBorrarFija(null)}>
        <p className="pv-dialogo-texto">Se quita de todas las semanas, también los días que editaste.</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" onClick={() => setBorrarFija(null)}>
            Cancelar
          </Boton>
          <Boton
            variante="peligro"
            ocupado={ocupado}
            onClick={() => borrarFija && void hacer({ op: 'borrar-fija', id: borrarFija.id }, () => setBorrarFija(null))}
          >
            Borrar
          </Boton>
        </div>
      </Dialogo>
      <Dialogo abierto={borrarSerie !== null} titulo="¿Borrar esta serie?" onCerrar={() => setBorrarSerie(null)}>
        <p className="pv-dialogo-texto">Se quitan todos sus días, también los que editaste.</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" onClick={() => setBorrarSerie(null)}>
            Cancelar
          </Boton>
          <Boton
            variante="peligro"
            ocupado={ocupado}
            onClick={() => borrarSerie && void hacer({ op: 'borrar-serie', id: borrarSerie.id }, () => setBorrarSerie(null))}
          >
            Borrar
          </Boton>
        </div>
      </Dialogo>
    </>
  );
}
