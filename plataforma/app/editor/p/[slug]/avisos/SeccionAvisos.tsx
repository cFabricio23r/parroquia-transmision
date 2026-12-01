'use client';
// F11 · Avisos fijos (W-avisos): lista ordenable (teclado con el menú del tirador y arrastre), interruptor por
// aviso y la edición dentro de la misma fila («Nuevo aviso», al final de la lista).
// Al cargar no se reescribe nada: la lista se muestra ordenada y se numera al primer cambio.
import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import {
  avisosQueVencen,
  clavesDeFilas,
  erroresAviso,
  fechaEnPalabras,
  lugarTrasMover,
  MAX_AVISOS,
  MAX_TEXTO,
  mover,
  moverA,
  numerar,
  ordenarAvisos,
  textoLugar,
  textoRango,
  ubicarAviso,
  vencido,
  venceHoy,
  type AvisoFijo,
} from '../../../../../lib/editor/avisos';
import { hoyIso } from '../../../../../lib/fecha';
import { Boton } from '../../../../componentes/Boton';
import { CajaRevisar } from '../../../../componentes/CajaRevisar';
import { CampoTexto, describirCon } from '../../../../componentes/CampoTexto';
import { Conteo } from '../../../../componentes/Conteo';
import { Dialogo } from '../../../../componentes/Dialogo';
import { Icono } from '../../../../componentes/Icono';
import { Interruptor } from '../../../../componentes/Interruptor';
import { CabezaSeccion } from '../CabezaSeccion';
import { useBorrador, useNotaVistaPrevia } from '../ProveedorBorrador';

export const TEXTO_AVISOS = 'Salen en la pantalla de Avisos durante la transmisión. Arrástralos para cambiar el orden.';
/** Cuántos avisos hay del tope, al lado del título: «3 de 10». */
export const textoConteoAvisos = (cuantos: number) => `${cuantos} de ${MAX_AVISOS}`;

type Seleccion = number | 'nuevo' | null;
type Formulario = { texto: string; detalle: string; desde: string; hasta: string };
const VACIO: Formulario = { texto: '', detalle: '', desde: '', hasta: '' };

const aFormulario = (a: AvisoFijo | undefined): Formulario =>
  a ? { texto: a.texto ?? '', detalle: a.detalle ?? '', desde: a.desde ?? '', hasta: a.hasta ?? '' } : VACIO;

/** Menú del tirador: «Subir», «Bajar», «Borrar aviso». Esc lo cierra y el foco vuelve al tirador. */
function MenuTirador({
  texto,
  onSubir,
  onBajar,
  onBorrar,
  arrastre,
}: {
  texto: string;
  onSubir: () => void;
  onBajar: () => void;
  onBorrar: () => void;
  arrastre: { onDragStart: () => void; onDragEnd: () => void };
}) {
  const [abierto, setAbierto] = useState(false);
  const tirador = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!abierto) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const fuera = (e: MouseEvent) => {
      if (!menu.current?.contains(e.target as Node) && e.target !== tirador.current) setAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [abierto]);

  const cerrar = () => {
    setAbierto(false);
    tirador.current?.focus();
  };
  const elegir = (accion: () => void) => {
    accion();
    cerrar();
  };
  const teclado = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cerrar();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Tab') {
      setAbierto(false);
    }
  };

  return (
    <span className="pv-tirador-caja">
      <button
        ref={tirador}
        type="button"
        className="pv-tirador"
        aria-label={`Mover ${texto}`}
        aria-haspopup="menu"
        aria-expanded={abierto}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', texto);
          arrastre.onDragStart();
        }}
        onDragEnd={arrastre.onDragEnd}
        onClick={() => setAbierto((a) => !a)}
      >
        <Icono nombre="grip" />
      </button>
      {abierto && (
        <ul ref={menu} role="menu" aria-label={`Mover ${texto}`} className="pv-menu-tirador" onKeyDown={teclado}>
          <li role="none">
            <button type="button" role="menuitem" tabIndex={-1} onClick={() => elegir(onSubir)}>
              Subir
            </button>
          </li>
          <li role="none">
            <button type="button" role="menuitem" tabIndex={-1} onClick={() => elegir(onBajar)}>
              Bajar
            </button>
          </li>
          <li role="none">
            <button type="button" role="menuitem" tabIndex={-1} className="pv-menu-tirador-peligro" onClick={() => elegir(onBorrar)}>
              Borrar aviso
            </button>
          </li>
        </ul>
      )}
    </span>
  );
}

/** El texto del aviso: varias líneas para escribir cómodo, pero sale en una sola (los saltos pasan a espacios). */
function CampoDetalle({ valor, error, onCambiar }: { valor: string; error?: string; onCambiar: (v: string) => void }) {
  return (
    <label className="pv-campo">
      <span id="aviso-detalle-etiqueta" className="pv-campo-etiqueta">
        Texto
      </span>
      <textarea
        id="aviso-detalle"
        name="aviso-detalle"
        className="pv-campo-control"
        rows={3}
        value={valor}
        aria-labelledby="aviso-detalle-etiqueta"
        aria-describedby={describirCon('aviso-detalle', 'sí', error)}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onCambiar(e.target.value.replace(/\s*\n\s*/g, ' '))}
      />
      <span id="aviso-detalle-ayuda" className="pv-campo-ayuda">
        Máximo {MAX_TEXTO} caracteres · {valor.trim().length} usados
      </span>
      {error && (
        <span id="aviso-detalle-error" className="pv-campo-error">
          <Icono nombre="alert" tamano={14} />
          {error}
        </span>
      )}
    </label>
  );
}

/** Fecha con el calendario adentro; sin el foco se lee de corrido («martes 8 dic 2026»). */
function CampoFecha({ id, etiqueta, valor, error, onCambiar }: { id: string; etiqueta: string; valor: string; error?: string; onCambiar: (v: string) => void }) {
  return (
    <label className="pv-campo pv-fecha">
      <span id={`${id}-etiqueta`} className="pv-campo-etiqueta">
        {etiqueta}
      </span>
      <span className="pv-campo-caja pv-campo-caja--icono">
        <Icono nombre="calendar" />
        <input
          id={id}
          name={id}
          type="date"
          className="pv-campo-control"
          value={valor}
          aria-labelledby={`${id}-etiqueta`}
          aria-describedby={describirCon(id, undefined, error)}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onCambiar(e.target.value)}
        />
        <span className={valor ? 'pv-fecha-texto' : 'pv-fecha-texto pv-fecha-texto--vacia'} aria-hidden="true">
          {valor ? fechaEnPalabras(valor) : 'Sin fecha'}
        </span>
      </span>
      {error && (
        <span id={`${id}-error`} className="pv-campo-error">
          <Icono nombre="alert" tamano={14} />
          {error}
        </span>
      )}
    </label>
  );
}

export const CLAVE_FORMULARIO_AVISOS = 'avisos';
export const TEXTO_SIN_GUARDAR = 'Este aviso tiene cambios sin guardar.';

/** Lo que se recuerda del formulario al cambiar de sección (vive en el proveedor). */
type Recuerdo = { seleccion: Seleccion; formulario: Formulario; original: Formulario };

const mismo = (a: Formulario, b: Formulario) => a.texto === b.texto && a.detalle === b.detalle && a.desde === b.desde && a.hasta === b.hasta;

/** El texto de la confirmación de «Borrar aviso». */
export const textoBorrarAviso = (texto: string) => `¿Borrar el aviso «${texto}»?`;

/** El texto del diálogo de cambios sin guardar al elegir otro aviso. */
export function textoSinGuardar(texto: string): string {
  const t = texto.trim();
  return t ? `Lo que escribiste en «${t}» todavía no está guardado.` : 'Lo que escribiste en el aviso nuevo todavía no está guardado.';
}

/** El título del diálogo cuando el aviso que se editaba ya no está como se cargó (fix2). */
export const TITULO_AVISO_CAMBIO = 'El aviso cambió';
export const textoAvisoCambio = (texto: string) =>
  `«${texto}» cambió o se borró en otra sesión. Lo que escribiste no se guardó encima de otro aviso.`;

export function SeccionAvisos() {
  const { borrador, cambiar, guardarYa, estados, formularios, recordarFormulario, protegerSalida } = useBorrador();
    const crudos = Array.isArray(borrador.avisos) ? (borrador.avisos as AvisoFijo[]) : [];
  const lista = ordenarAvisos(crudos.filter((a) => a && typeof a === 'object'));
  const hoy = hoyIso();
  const lleno = lista.length >= MAX_AVISOS;
  // Debajo de la vista previa: los que ya terminaron y los que vencen hoy.
  const porRevisar = [
    ...estados.avisos.avisos.map((p) => ({ titulo: p.titulo, detalle: p.detalle })),
    ...avisosQueVencen(lista, hoy).map((t) => ({ titulo: 'Revisa:', detalle: t, enLinea: true })),
  ];
  useNotaVistaPrevia(porRevisar.length ? <CajaRevisar problemas={porRevisar} etiqueta="Avisos para revisar" /> : null, JSON.stringify(porRevisar));

  // Lo escrito y no guardado vuelve al volver a la sección (spec, sección 3: lo escrito no se pierde).
  const recuerdo = formularios[CLAVE_FORMULARIO_AVISOS]?.valor as Recuerdo | undefined;
  const [seleccion, setSeleccion] = useState<Seleccion>(() => recuerdo?.seleccion ?? null);
  const [formulario, setFormulario] = useState<Formulario>(() => recuerdo?.formulario ?? VACIO);
  // Lo que el formulario tenía al cargarse: si lo escrito difiere, está sin guardar.
  const [original, setOriginal] = useState<Formulario>(() => recuerdo?.original ?? VACIO);
  const sucio = !mismo(formulario, original);
  // Sin elección, ninguno se edita; con la lista vacía (o con algo escrito sin elección), «Nuevo aviso».
  const efectiva: Seleccion =
    seleccion === 'nuevo' || lista.length === 0 || (seleccion === null && sucio) ? 'nuevo' : seleccion === null || seleccion < lista.length ? seleccion : 0;
  const [errores, setErrores] = useState<ReturnType<typeof erroresAviso>>({});
  const [arrastrando, setArrastrando] = useState<number | null>(null);
  const [sobre, setSobre] = useState<number | null>(null);
  const [pendiente, setPendiente] = useState<Seleccion>(null);
  const [borrando, setBorrando] = useState<number | null>(null);
  // Después de «Subir» o «Bajar», el foco vuelve al tirador del aviso movido (ya redibujado) y se
  // anuncia su lugar nuevo (spec, sección 5: el teclado es la forma accesible de reordenar).
  const [movido, setMovido] = useState<{ clave: string; n: number } | null>(null);
  const [anuncio, setAnuncio] = useState('');
  const filas = clavesDeFilas(lista);
  const listaRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!movido) return;
    const fila = [...(listaRef.current?.querySelectorAll<HTMLElement>('.pv-aviso-fila') ?? [])].find((li) => li.dataset.clave === movido.clave);
    fila?.querySelector<HTMLElement>('.pv-tirador')?.focus();
  }, [movido]);

  useEffect(() => {
    recordarFormulario(CLAVE_FORMULARIO_AVISOS, sucio ? { valor: { seleccion, formulario, original } satisfies Recuerdo, sucio: true } : undefined);
    // recordarFormulario hace siempre lo mismo, pero cambia de identidad en cada render del proveedor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sucio, seleccion, formulario, original]);

  // El formulario sigue al aviso por lo que tenía al cargarse (`original`), no por su índice (fix2):
  // si la lista cambia desde afuera («Ver lo suyo», una fusión con otra sesión), en ese índice puede
  // haber otro aviso. Si el aviso se movió, la elección lo sigue; si ya no está y no hay nada escrito,
  // se carga el que quedó en su lugar; si hay algo escrito, se deja y «Guardar aviso» pregunta.
  const ubicada = efectiva === null ? null : ubicarAviso(lista, original, efectiva);
  const firmaLista = JSON.stringify(lista.map(aFormulario));
  useEffect(() => {
    if (efectiva === null || ubicada === efectiva) return;
    if (ubicada !== null) {
      setSeleccion(ubicada);
      return;
    }
    if (sucio) return;
    const f = efectiva === 'nuevo' ? VACIO : aFormulario(lista[efectiva]);
    setFormulario(f);
    setOriginal(f);
    setErrores({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firmaLista, efectiva, ubicada]);
  const [avisoCambio, setAvisoCambio] = useState(false);

  const escribir = (nueva: AvisoFijo[]) => cambiar('avisos', nueva.length ? numerar(nueva) : undefined);

  /** Carga en el formulario el aviso `s` de `l` (o el formulario vacío), descartando lo escrito. */
  const cargar = (s: number | 'nuevo', l: AvisoFijo[] = lista) => {
    const f = s === 'nuevo' ? VACIO : aFormulario(l[s]);
    setSeleccion(s);
    setFormulario(f);
    setOriginal(f);
    setErrores({});
  };

  // Al abrir la edición el foco va al título; al cerrarla vuelve al lápiz de su fila (o a «Nuevo aviso»).
  const [foco, setFoco] = useState<{ a: 'titulo' | { clave: string | null } } | null>(null);
  useEffect(() => {
    if (!foco) return;
    if (foco.a === 'titulo') return document.getElementById('aviso-texto')?.focus();
    const clave = foco.a.clave;
    const fila = [...(listaRef.current?.querySelectorAll<HTMLElement>('.pv-aviso-fila') ?? [])].find((li) => li.dataset.clave === clave);
    (fila?.querySelector<HTMLElement>('.pv-aviso-editar') ?? document.getElementById('pv-aviso-nuevo'))?.focus();
  }, [foco]);

  /** Cierra la edición sin guardar lo que falte. `l` es la lista como queda. */
  const cerrar = (l: AvisoFijo[] = lista, i: Seleccion = efectiva) => {
    setSeleccion(null);
    setFormulario(VACIO);
    setOriginal(VACIO);
    setErrores({});
    setFoco({ a: { clave: typeof i === 'number' ? (clavesDeFilas(l)[i] ?? null) : null } });
  };

  const elegir = (s: number | 'nuevo') => {
    if (s === efectiva) return setFoco({ a: 'titulo' });
    if (sucio) setPendiente(s);
    else {
      cargar(s);
      setFoco({ a: 'titulo' });
    }
  };

  const reordenar = (nueva: AvisoFijo[], desde: number, hasta: number) => {
    cambiar('avisos', nueva);
    if (typeof efectiva !== 'number') return;
    // El formulario sigue al aviso que se edita, sea o no el movido: cualquier aviso que cruce por
    // encima corre su lugar. Sin esto «Guardar aviso» escribía encima de otro aviso (revisión, F11).
    setSeleccion(lugarTrasMover(efectiva, desde, hasta));
  };

  /** «Subir» / «Bajar» desde el menú del tirador. */
  const moverConMenu = (i: number, delta: -1 | 1) => {
    const hasta = Math.min(lista.length - 1, Math.max(0, i + delta));
    const nueva = mover(lista, i, delta);
    reordenar(nueva, i, hasta);
    setMovido((m) => ({ clave: clavesDeFilas(nueva)[hasta], n: (m?.n ?? 0) + 1 }));
    setAnuncio(textoLugar(lista[i]?.texto ?? '', hasta, lista.length));
  };

  const borrar = (i: number) => {
    const nueva = lista.filter((_, j) => j !== i);
    escribir(nueva);
    setBorrando(null);
    if (efectiva === i) cerrar(nueva, null);
    else if (typeof efectiva === 'number' && i < efectiva) {
      // El aviso que se está editando sube un lugar: el formulario lo sigue, con lo escrito.
      setSeleccion(efectiva - 1);
    }
  };

  /** Guarda el formulario en el borrador y devuelve la lista y el lugar del aviso; `false` si tiene errores o si el aviso ya no está. */
  const guardar = (comoNuevo = false): false | { lista: AvisoFijo[]; lugar: number } => {
    const aviso: AvisoFijo = { texto: formulario.texto.trim() };
    if (formulario.detalle.trim()) aviso.detalle = formulario.detalle.trim();
    if (formulario.desde) aviso.desde = formulario.desde;
    if (formulario.hasta) aviso.hasta = formulario.hasta;
    const e = erroresAviso(aviso);
    setErrores(e);
    if (Object.keys(e).length) return false;
    // El aviso que se editaba cambió o se borró desde afuera: no se escribe encima del que quedó en su
    // índice; se pregunta (fix2, F11).
    if (efectiva === null) return false;
    if (efectiva !== 'nuevo' && ubicada === null && !comoNuevo) {
      setAvisoCambio(true);
      return false;
    }
    let nueva: AvisoFijo[];
    let lugar: number;
    if (efectiva === 'nuevo' || comoNuevo) {
      if (lleno) return false;
      nueva = [...lista, aviso];
      lugar = lista.length;
      setSeleccion(lugar);
    } else {
      const anterior = lista[efectiva];
      const actualizado: AvisoFijo = { ...aviso };
      if (anterior?.activo === false) actualizado.activo = false;
      nueva = lista.map((a, i) => (i === efectiva ? actualizado : a));
      lugar = efectiva;
    }
    escribir(nueva);
    // El formulario queda como quedó en el borrador (recortado): ya no está sin guardar.
    const f = aFormulario(aviso);
    setFormulario(f);
    setOriginal(f);
    void guardarYa();
    return { lista: nueva, lugar };
  };

  /** «Guardar aviso»: guarda y cierra la edición. */
  const guardarYCerrar = (comoNuevo = false) => {
    const r = guardar(comoNuevo);
    if (r) cerrar(r.lista, r.lugar);
  };

  // Ir a otra sección con lo escrito sin guardar pregunta antes (GuardiaSalida, ronda final): «Editar
  // aviso» no se guarda solo. Se pone en cada render, así la guardia usa siempre lo escrito de ahora.
  useEffect(() => {
    protegerSalida(
      CLAVE_FORMULARIO_AVISOS,
      sucio
        ? {
            texto: textoSinGuardar(formulario.texto),
            etiquetaGuardar: 'Guardar aviso',
            guardar: () => {
              if (!guardar()) return false;
              recordarFormulario(CLAVE_FORMULARIO_AVISOS, undefined);
              return true;
            },
            descartar: () => {
              cerrar();
              recordarFormulario(CLAVE_FORMULARIO_AVISOS, undefined);
            },
          }
        : null,
    );
  });
  useEffect(
    () => () => protegerSalida(CLAVE_FORMULARIO_AVISOS, null),
    // protegerSalida escribe en una referencia del proveedor, pero cambia de identidad en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const resolverPendiente = (accion: 'guardar' | 'descartar') => {
    const destino = pendiente;
    setPendiente(null);
    if (destino === null) return;
    if (accion === 'guardar' && !guardar()) return;
    cargar(destino);
    setFoco({ a: 'titulo' });
  };

  const soltarEn = (i: number) => ({
    onDragOver: (e: DragEvent) => {
      if (arrastrando === null) return;
      e.preventDefault();
      setSobre(i);
    },
    onDragLeave: () => setSobre((s) => (s === i ? null : s)),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      if (arrastrando !== null && arrastrando !== i) reordenar(moverA(lista, arrastrando, i), arrastrando, i);
      setArrastrando(null);
      setSobre(null);
    },
  });

  const campos = (
    <>
      <CampoTexto id="aviso-texto" etiqueta="Título" value={formulario.texto} error={errores.texto} onChange={(e) => setFormulario({ ...formulario, texto: e.target.value })} />
      <CampoDetalle valor={formulario.detalle} error={errores.detalle} onCambiar={(detalle) => setFormulario({ ...formulario, detalle })} />
      <div className="pv-fila-campos">
        <CampoFecha id="aviso-desde" etiqueta="Desde" valor={formulario.desde} onCambiar={(desde) => setFormulario({ ...formulario, desde })} />
        <CampoFecha id="aviso-hasta" etiqueta="Hasta" valor={formulario.hasta} error={errores.fechas} onCambiar={(hasta) => setFormulario({ ...formulario, hasta })} />
      </div>
      <div className="pv-avisos-acciones">
        {typeof efectiva === 'number' && (
          <Boton variante="fantasma-peligro" className="pv-accion-izquierda" onClick={() => setBorrando(efectiva)}>
            <Icono nombre="trash" />
            Borrar aviso
          </Boton>
        )}
        {lista.length > 0 && (
          <Boton variante="fantasma" onClick={() => cerrar()}>
            Cancelar
          </Boton>
        )}
        <Boton onClick={() => guardarYCerrar()}>Guardar aviso</Boton>
      </div>
    </>
  );
  const sinGuardar = sucio && (
    <span className="pv-avisos-sin-guardar" role="status">
      {TEXTO_SIN_GUARDAR}
    </span>
  );

  return (
    <>
      <CabezaSeccion
        titulo={<span id="pv-titulo-avisos">Avisos fijos</span>}
        texto={TEXTO_AVISOS}
        chip={<Conteo texto={textoConteoAvisos(lista.length)} unidad="avisos" />}
        acciones={
          <>
            {lleno && (
              <span id="pv-avisos-lleno" className="pv-campo-ayuda">
                Hasta 10 avisos.
              </span>
            )}
            <Boton id="pv-aviso-nuevo" variante="secundario" ocupado={lleno} aria-describedby={lleno ? 'pv-avisos-lleno' : undefined} onClick={() => !lleno && elegir('nuevo')}>
              <Icono nombre="plus" />
              Nuevo aviso
            </Boton>
          </>
        }
      />
      <section className="pv-seccion-form" aria-labelledby="pv-titulo-avisos">
      <p id="pv-avisos-anuncio" className="pv-solo-lectores" aria-live="polite">
        {anuncio}
      </p>
      <ul ref={listaRef} className="pv-avisos-lista" aria-label="Avisos fijos">
        {lista.length === 0 && <li className="pv-avisos-vacia">Todavía no hay avisos fijos.</li>}
        {lista.map((a, i) => {
          const termino = a.activo !== false && vencido(a, hoy);
          const marcado = termino || (a.activo !== false && venceHoy(a, hoy));
          const editando = efectiva === i;
          const tirador = (
            <MenuTirador
              texto={a.texto}
              onSubir={() => moverConMenu(i, -1)}
              onBajar={() => moverConMenu(i, 1)}
              onBorrar={() => setBorrando(i)}
              arrastre={{ onDragStart: () => setArrastrando(i), onDragEnd: () => (setArrastrando(null), setSobre(null)) }}
            />
          );
          return (
            <li
              key={filas[i]}
              data-clave={filas[i]}
              className={['pv-aviso-fila', editando && 'pv-aviso-fila--elegido', sobre === i && arrastrando !== null && arrastrando !== i && 'pv-aviso-fila--sobre']
                .filter(Boolean)
                .join(' ')}
              {...soltarEn(i)}
            >
              {editando ? (
                <section className="pv-avisos-form" aria-labelledby="pv-avisos-form-titulo">
                  <div className="pv-avisos-form-cabeza">
                    {tirador}
                    <h2 id="pv-avisos-form-titulo" className="pv-avisos-form-titulo">
                      Editando «<span className="pv-aviso-titulo">{a.texto}</span>»
                    </h2>
                    {sinGuardar}
                  </div>
                  {campos}
                </section>
              ) : (
                <>
                  {tirador}
                  <span className="pv-fila-textos pv-aviso-textos">
                    <span className="pv-fila-titulo pv-aviso-titulo">{a.texto}</span>
                    {a.detalle && <span className="pv-fila-texto">{a.detalle}</span>}
                  </span>
                  <span className={['pv-aviso-rango', marcado && 'pv-chip pv-chip--ambar', termino && 'pv-aviso-rango--vencido'].filter(Boolean).join(' ')}>{textoRango(a, hoy)}</span>
                  <Interruptor
                    etiqueta={`Mostrar ${a.texto}`}
                    activo={a.activo !== false}
                    onCambiar={(v) =>
                      escribir(
                        lista.map((x, j) => {
                          if (j !== i) return x;
                          const copia: AvisoFijo = { ...x };
                          if (v) delete copia.activo;
                          else copia.activo = false;
                          return copia;
                        }),
                      )
                    }
                  />
                  <Boton variante="fantasma" compacto className="pv-boton-icono pv-boton-suave pv-aviso-editar" aria-label={`Editar ${a.texto}`} onClick={() => elegir(i)}>
                    <Icono nombre="edit" />
                  </Boton>
                </>
              )}
            </li>
          );
        })}
        {efectiva === 'nuevo' && (
          <li className="pv-aviso-fila--elegido">
            <section className="pv-avisos-form" aria-labelledby="pv-avisos-form-titulo">
              <div className="pv-avisos-form-cabeza">
                <h2 id="pv-avisos-form-titulo" className="pv-avisos-form-titulo">
                  Nuevo aviso
                </h2>
                {sinGuardar}
              </div>
              {campos}
            </section>
          </li>
        )}
      </ul>
      <Dialogo abierto={pendiente !== null} titulo="Cambios sin guardar" onCerrar={() => setPendiente(null)}>
        <p className="pv-dialogo-texto">{textoSinGuardar(formulario.texto)}</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" className="pv-accion-izquierda" onClick={() => setPendiente(null)}>
            Seguir editando
          </Boton>
          <Boton variante="peligro" onClick={() => resolverPendiente('descartar')}>
            Descartar cambios
          </Boton>
          <Boton onClick={() => resolverPendiente('guardar')}>Guardar aviso</Boton>
        </div>
      </Dialogo>
      <Dialogo abierto={avisoCambio} titulo={TITULO_AVISO_CAMBIO} onCerrar={() => setAvisoCambio(false)}>
        <p className="pv-dialogo-texto">{textoAvisoCambio(original.texto)}</p>
        {lleno && <p className="pv-dialogo-texto">Ya hay 10 avisos: borra uno para guardar este como nuevo.</p>}
        <div className="pv-dialogo-acciones">
          <Boton
            variante="secundario"
            onClick={() => {
              setAvisoCambio(false);
              cerrar(lista, null);
            }}
          >
            Descartar lo mío
          </Boton>
          <Boton
            ocupado={lleno}
            onClick={() => {
              if (lleno) return;
              setAvisoCambio(false);
              guardarYCerrar(true);
            }}
          >
            Guardar como aviso nuevo
          </Boton>
        </div>
      </Dialogo>
      <Dialogo abierto={borrando !== null} titulo="Borrar aviso" onCerrar={() => setBorrando(null)}>
        <p className="pv-dialogo-texto">{borrando !== null ? textoBorrarAviso(lista[borrando]?.texto ?? '') : ''}</p>
        <div className="pv-dialogo-acciones">
          <Boton variante="fantasma" onClick={() => setBorrando(null)}>
            Cancelar
          </Boton>
          <Boton variante="peligro" onClick={() => borrando !== null && borrar(borrando)}>
            Sí, borrar
          </Boton>
        </div>
      </Dialogo>
      </section>
    </>
  );
}
