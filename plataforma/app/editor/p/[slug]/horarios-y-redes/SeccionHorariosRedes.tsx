'use client';
// F10 · Horarios y redes (W-horarios): lista de horarios con su diálogo y los campos de redes,
// que se convierten en direcciones https:// al escribir (Decisión 13).
import { useEffect, useRef, useState } from 'react';
import { aFormaNueva, filaHorario, MAX_HORARIOS } from '../../../../../lib/editor/horarios';
import { CAMPOS_REDES, normalizarRed, ponerRed, type EntradaRed } from '../../../../../lib/editor/redes';
import { Boton } from '../../../../componentes/Boton';
import { CampoTexto } from '../../../../componentes/CampoTexto';
import { Grupo } from '../../../../componentes/Grupo';
import { Icono } from '../../../../componentes/Icono';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador, useNotaVistaPrevia } from '../ProveedorBorrador';
import { DialogoHorario } from './DialogoHorario';

export const TEXTO_HORARIOS = 'Lo que ve la gente en la pantalla de Horarios. Si lo pides, también salen en Avisos y Gracias.';
export const NOTA_HORARIOS = 'Las horas de un mismo día van juntas. Con más de 4 horarios la lista se compacta sola para que quepan todos.';

/** Un campo de red: guarda su texto local; solo lo que se puede convertir llega al borrador. */
function CampoRed({ red, etiqueta, icono, ejemplo }: (typeof CAMPOS_REDES)[number]) {
  const { borrador, cambiar } = useBorrador();
  const redes = Array.isArray(borrador.redes) ? (borrador.redes as EntradaRed[]) : undefined;
  const enBorrador = redes?.find((r) => r?.red === red)?.texto ?? '';
  const [valor, setValor] = useState(enBorrador);
  const [error, setError] = useState<string | undefined>();
  const ultimo = useRef(enBorrador);
  useEffect(() => {
    if (enBorrador !== ultimo.current) {
      ultimo.current = enBorrador;
      setValor(enBorrador);
      setError(undefined);
    }
  }, [enBorrador]);

  return (
    <CampoTexto
      id={`red-${red}`}
      etiqueta={etiqueta}
      icono={icono}
      placeholder={ejemplo}
      value={valor}
      error={error}
      onChange={(e) => {
        setValor(e.target.value);
        const r = normalizarRed(red, e.target.value);
        if (r && 'error' in r) return setError(r.error);
        setError(undefined);
        ultimo.current = r ? r.texto : '';
        cambiar('redes', ponerRed(Array.isArray(borrador.redes) ? (borrador.redes as EntradaRed[]) : undefined, red, r));
      }}
    />
  );
}

export function SeccionHorariosRedes() {
  const { borrador } = useBorrador();
  const horarios = (Array.isArray(borrador.horarios) ? borrador.horarios : []).map((h) => aFormaNueva(h));
  const [dialogo, setDialogo] = useState<{ abierto: boolean; indice: number | null }>({ abierto: false, indice: null });
  const lleno = horarios.length >= MAX_HORARIOS;
  useNotaVistaPrevia(NOTA_HORARIOS, 'horarios');
  const redes = (...cuales: string[]) => CAMPOS_REDES.filter((c) => cuales.includes(c.red)).map((c) => <CampoRed key={c.red} {...c} />);

  return (
    <>
      <CabezaSeccion titulo={<span id="pv-titulo-horarios">Horarios y redes</span>} texto={TEXTO_HORARIOS} />
      <section className="pv-seccion-form" aria-labelledby="pv-titulo-horarios">
        <Grupo
          id="pv-horarios-titulo"
          titulo="Horarios del templo parroquial"
          texto={lleno ? <span id="pv-horarios-lleno">Hasta 12 horarios.</span> : undefined}
          accion={
            <Boton
              variante="secundario"
              compacto
              ocupado={lleno}
              aria-describedby={lleno ? 'pv-horarios-lleno' : undefined}
              onClick={() => !lleno && setDialogo({ abierto: true, indice: null })}
            >
              <Icono nombre="plus" tamano={14} />
              Agregar horario
            </Boton>
          }
        >
          {horarios.length === 0 ? (
            <p className="pv-horarios-vacio">Todavía no hay horarios.</p>
          ) : (
            <ul className="pv-filas" aria-label="Horarios">
              {horarios.map((h, i) => {
                const fila = filaHorario(h);
                return (
                  <li key={i} className="pv-fila pv-horario">
                    <span className="pv-fila-textos">
                      <span className="pv-fila-titulo">{h.dia}</span>
                      {fila.detalle && <span className="pv-fila-texto">{fila.detalle}</span>}
                    </span>
                    <span className="pv-horario-hs">{fila.horas}</span>
                    <Boton variante="fantasma" compacto className="pv-boton-icono pv-boton-suave" aria-label={`Editar ${h.dia}`} onClick={() => setDialogo({ abierto: true, indice: i })}>
                      <Icono nombre="edit" />
                    </Boton>
                  </li>
                );
              })}
            </ul>
          )}
        </Grupo>
        <Grupo id="pv-redes-titulo" titulo="Redes y contacto" texto="Salen debajo de los horarios. Inicio, Avisos y Gracias también pueden mostrarlas.">
          {redes('facebook', 'youtube')}
          <div className="pv-fila-campos">{redes('instagram', 'whatsapp')}</div>
          {redes('web')}
          <span className="pv-campo-ayuda">Los campos vacíos no salen en pantalla.</span>
        </Grupo>
        <DialogoHorario abierto={dialogo.abierto} indice={dialogo.indice} onCerrar={() => setDialogo({ abierto: false, indice: dialogo.indice })} />
      </section>
    </>
  );
}
