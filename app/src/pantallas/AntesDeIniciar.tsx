// «Antes de iniciar» y «Empezando…» (tableros P-antes, P-antes-bateria y P-cuenta). La vista previa y el panel
// los pone App, para que no se recarguen al cambiar de pantalla. La lista «Antes de salir al aire» tapa el panel,
// que sigue montado; con «Ver» se quita para revisar o completar los datos sin volver a vertical.
import { useLayoutEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { TEXTOS_AJUSTES } from '../ajustes/origen';
import type { Aviso } from '../avisos/avisos';
import Avisos, { CajaSobreVideo } from '../componentes/Avisos';
import Boton from '../componentes/Boton';
import EsquinasVisor from '../componentes/EsquinasVisor';
import Icono, { type NombreIcono } from '../componentes/Icono';
import { F, M, SOBRE } from '../componentes/tema';
import { crearEstilos, useTema } from '../componentes/temaApp';
import { formatoBateria, textoRed } from '../estado/formato';
import { INICIAR_ALTO, INICIAR_HUECO, type Rect } from '../estado/lugares';

export type EstadoVista = 'sin_permiso' | 'preparando' | 'lista' | 'error';

interface Props {
  vista: EstadoVista;
  /** null mientras se leen los Ajustes. */
  claveLista: boolean | null;
  /** La clave está bien y lo que falta (o está mal) es el servidor. */
  faltaServidor?: boolean;
  /** La parroquia cambió su clave y este celular tenía la suya: se usa la nueva. */
  claveNueva?: boolean;
  /** Mensaje del último corte o error (en español, sin datos de la clave). */
  mensaje: string | null;
  terminada: boolean;
  /** Red, batería y calor. */
  avisos: Aviso[];
  hayRed: boolean;
  /** El tipo de red de expo-network; null si no se sabe. */
  tipoRed: string | null;
  /** De 0 a 1; null si no se sabe. */
  bateria: number | null;
  /** true cargando, false desenchufado, null si no se sabe. */
  cargando: boolean | null;
  /** false: No molestar está apagado y la fila lleva «Activar». null: no se sabe. */
  noMolestar: boolean | null;
  onActivarNoMolestar: () => void;
  onIniciar: () => void;
  onAjustes: () => void;
  onPrepararOtraVez: () => void;
  /** Vuelve a Preparar, en vertical (Tarea 9c). */
  onVolverAPreparar: () => void;
  /** Abre «Elegir transmisión» (plan 3b). */
  onVerSemana: () => void;
  /** Lo que dice el selector: la transmisión puesta y, si se sabe, cómo está. */
  transmision: { nombre: string; detalle: string };
  /** Cómo están los datos («falta 1 dato»); null si no se sabe. */
  datos: string | null;
  faltanDatos: boolean;
  /** Los datos (el panel) a la vista en vez de la lista. */
  datosALaVista: boolean;
  onDatos: (aLaVista: boolean) => void;
  /** Facebook directo (Tarea 10): con principal, la fila dice dónde sale en vez de «clave guardada». */
  tira?: { principal: string; extras: string | null; paginas: number; titulo?: string; onCambiar: () => void } | null;
  /** YouTube (Tarea 8): el interruptor de este celular. Si no se pasa (la parroquia no tiene clave), la fila no aparece. */
  youtube?: { encendido: boolean; onCambiar: (encendido: boolean) => void };
  /** Ya se tocó Iniciar y todavía no sale: lo demás se apaga y queda «Cancelar». */
  empezando?: boolean;
  onCancelar: () => void;
  zonaVista: Rect;
  zonaAbajo: Rect;
  zonaPanel: Rect;
}

// Debajo de esto, sin cargador, la fila avisa (tablero P-antes-bateria). El aviso al aire sigue en 15 %.
const BATERIA_JUSTA = 0.2;
const DOBLE_TOQUE_MS = 800;

// `falta` es una recomendación; `aviso` va en ámbar; `sin_dato` no cuenta en «n de m listos».
type EstadoFila = 'bien' | 'falta' | 'aviso' | 'sin_dato';

function Fila(p: {
  icono: NombreIcono;
  titulo: string;
  detalle: string;
  extra?: string;
  estado: EstadoFila;
  boton?: { texto: string; etiqueta: string; fantasma?: boolean; desactivado?: boolean; onPress: () => void };
  primera?: boolean;
  /** Un interruptor a la derecha, en vez del botón. */
  interruptor?: { valor: boolean; etiqueta: string; desactivado?: boolean; onCambiar: (v: boolean) => void };
}) {
  const t = useTema();
  const e = usarEstilos();
  const aviso = p.estado === 'aviso';
  const dicho = p.estado === 'bien' ? ', listo' : p.estado === 'sin_dato' ? '' : ', falta';
  return (
    <View style={[e.fila, p.boton && e.filaConBoton, !p.primera && e.filaRaya]}>
      <Icono nombre={p.icono} color={aviso ? t.aviso : t.suave} />
      <View style={e.filaTextos} accessible accessibilityLabel={`${p.titulo}${dicho}. ${p.detalle}${p.extra ? `. ${p.extra}` : ''}`}>
        <Text style={e.filaTitulo}>{p.titulo}</Text>
        <Text style={[e.filaDetalle, aviso && e.filaAviso]} numberOfLines={p.extra ? 1 : undefined}>
          {p.detalle}
        </Text>
        {p.extra ? (
          <Text style={e.filaDetalle} numberOfLines={1}>
            {p.extra}
          </Text>
        ) : null}
      </View>
      {p.estado === 'bien' ? <Icono nombre="check" color={t.bien} tamano={16} grosor={3} /> : null}
      {aviso ? <Icono nombre="alert" color={t.aviso} /> : null}
      {p.boton ? (
        <Boton
          texto={p.boton.texto}
          etiqueta={p.boton.etiqueta}
          variante={p.boton.fantasma ? 'fantasma' : 'secundario'}
          desactivado={p.boton.desactivado}
          onPress={p.boton.onPress}
          estilo={p.boton.fantasma ? undefined : e.filaBoton}
        />
      ) : null}
      {p.interruptor ? (
        <Switch
          value={p.interruptor.valor}
          onValueChange={p.interruptor.onCambiar}
          disabled={p.interruptor.desactivado}
          accessibilityRole="switch"
          accessibilityLabel={p.interruptor.etiqueta}
          accessibilityState={{ checked: p.interruptor.valor, disabled: p.interruptor.desactivado === true }}
          trackColor={{ false: t.linea2, true: t.bien }}
          // Un color por estado, con contraste de al menos 3:1 contra su riel en los dos temas
          // (WCAG 1.4.11): superficie sobre «bien» si está encendido, tinta sobre linea2 si no.
          thumbColor={p.interruptor.valor ? t.superficie : t.tinta}
        />
      ) : null}
    </View>
  );
}

export default function AntesDeIniciar(p: Props) {
  const t = useTema();
  const e = usarEstilos();
  const empezando = p.empezando === true;
  // «Iniciar» y «Cancelar» comparten lugar: el segundo toque de un doble toque no cuenta.
  const cambio = useRef({ empezando, en: -Infinity });
  useLayoutEffect(() => {
    if (cambio.current.empezando !== empezando) cambio.current = { empezando, en: Date.now() };
  }, [empezando]);
  const sinDobleToque = (hacer: () => void) => () => {
    if (Date.now() - cambio.current.en >= DOBLE_TOQUE_MS) hacer();
  };
  const puede = p.vista === 'lista' && p.claveLista === true;
  const motivo =
    p.vista === 'sin_permiso'
      ? 'falta permiso de cámara y micrófono'
      : p.vista === 'preparando'
        ? 'preparando la cámara…'
        : p.vista === 'error'
          ? 'la cámara no está lista'
          : p.claveLista === false
            ? 'primero completa Ajustes'
            : 'leyendo los ajustes…';
  const listaALaVista = !p.datosALaVista || empezando;

  const filas: Parameters<typeof Fila>[0][] = [];
  filas.push({
    icono: p.hayRed ? 'wifi' : 'wifioff',
    titulo: 'Conexión',
    detalle: p.hayRed ? textoRed(true, p.tipoRed) : 'Sin internet · revisa el wifi o los datos',
    estado: p.hayRed ? 'bien' : 'aviso',
  });
  const nivel = formatoBateria(p.bateria);
  const bateriaBaja =
    p.avisos.some((a) => a.id === 'bateria') || (nivel !== null && (p.bateria ?? 1) <= BATERIA_JUSTA && p.cargando !== true);
  filas.push({
    icono: 'battery',
    titulo: 'Batería',
    detalle:
      nivel === null
        ? 'No se sabe cuánta queda'
        : `${nivel} · ${bateriaBaja && p.cargando !== true ? 'conecta el cargador antes de empezar' : p.cargando === true ? 'cargando' : p.cargando === false ? 'sin cargador' : 'conectada, sin cargar'}`,
    estado: nivel === null ? 'sin_dato' : bateriaBaja ? 'aviso' : 'bien',
  });
  filas.push(
    p.noMolestar === true
      ? { icono: 'phone', titulo: 'No molestar', detalle: 'Activado: una llamada no corta la transmisión', estado: 'bien' }
      : p.noMolestar === false
        ? {
            icono: 'phone',
            titulo: 'No molestar',
            detalle: 'Una llamada corta la transmisión',
            estado: 'falta',
            boton: { texto: 'Activar', etiqueta: 'Activar No molestar: abre los ajustes del celular', desactivado: empezando, onPress: p.onActivarNoMolestar },
          }
        : { icono: 'phone', titulo: 'No molestar', detalle: 'No se sabe si está activado', estado: 'sin_dato' },
  );
  const abrirAjustes = { texto: 'Ajustes', etiqueta: 'Abrir Ajustes', desactivado: empezando, onPress: p.onAjustes };
  if (p.tira) {
    filas.push({
      icono: 'facebook',
      titulo: p.tira.paginas === 1 ? 'Facebook · 1 página' : `Facebook · ${p.tira.paginas} páginas`,
      detalle: p.tira.extras ? `${p.tira.principal} · y en ${p.tira.extras}` : p.tira.principal,
      extra: p.tira.titulo,
      estado: 'bien',
      boton: { texto: 'Cambiar', etiqueta: 'Cambiar dónde sale en Facebook', fantasma: true, desactivado: empezando, onPress: p.tira.onCambiar },
    });
  }
  if (p.claveLista === false) {
    filas.push({ icono: 'lock', titulo: p.faltaServidor ? 'Servidor de Facebook' : 'Clave de Facebook', detalle: p.faltaServidor ? 'Falta el servidor de Facebook' : 'Falta la clave de Facebook', estado: 'aviso', boton: abrirAjustes });
  } else if (!p.tira) {
    filas.push({
      icono: 'facebook',
      titulo: 'Facebook',
      detalle: p.claveLista === true ? 'Clave guardada' : 'Leyendo los ajustes…',
      estado: p.claveLista === true ? 'bien' : 'sin_dato',
    });
  }
  if (p.claveNueva) {
    filas.push({ icono: 'lock', titulo: TEXTOS_AJUSTES.claveNuevaCorta, detalle: 'Se usa la nueva; en Ajustes puedes volver a la de este celular', estado: 'aviso', boton: abrirAjustes });
  }
  if (p.youtube) {
    filas.push({
      icono: 'video',
      titulo: 'También en YouTube',
      detalle: p.youtube.encendido ? 'Sale también en el canal de la parroquia' : 'Solo Facebook',
      estado: 'sin_dato',
      interruptor: { valor: p.youtube.encendido, etiqueta: 'También en YouTube', desactivado: empezando, onCambiar: p.youtube.onCambiar },
    });
  }
  const contadas = filas.filter((f) => f.estado !== 'sin_dato');
  const listas = contadas.filter((f) => f.estado === 'bien').length;
  const hayAviso = filas.some((f) => f.estado === 'aviso');
  const faltan = contadas.length - listas;
  const resumen = hayAviso ? `${faltan === 1 ? 'Falta' : 'Faltan'} ${faltan} de ${contadas.length}` : `${listas} de ${contadas.length} listos`;

  // Con la lista a la vista, la red y la batería ya están en sus filas.
  const sobreVideo = listaALaVista ? p.avisos.filter((a) => a.id !== 'sin_red' && a.id !== 'bateria') : p.avisos;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={[e.sobreVista, p.zonaVista]} pointerEvents="box-none">
        {empezando ? (
          <View style={e.velo} accessibilityLiveRegion="polite" accessible accessibilityLabel="Empezando. Facebook puede tardar hasta un minuto.">
            <Text style={e.veloTitulo} maxFontSizeMultiplier={1.3}>
              Empezando…
            </Text>
            <Text style={e.veloTexto} maxFontSizeMultiplier={1.3}>
              {'Facebook está preparando la transmisión.\nPuede tardar hasta un minuto.'}
            </Text>
          </View>
        ) : (
          <Text style={e.etiqueta} maxFontSizeMultiplier={1.3}>
            VISTA PREVIA · NADIE LA VE TODAVÍA
          </Text>
        )}
        <EsquinasVisor alAire={false} />
        <View style={e.avisos} pointerEvents="box-none">
          <Avisos avisos={sobreVideo} />
          {p.terminada ? <CajaSobreVideo nivel="bien" icono="check" texto="La transmisión terminó." /> : null}
          {p.mensaje ? <CajaSobreVideo nivel="ambar" icono="alert" texto={p.mensaje} /> : null}
          {p.vista === 'sin_permiso' || p.vista === 'error' ? (
            <CajaSobreVideo
              nivel="ambar"
              icono="video"
              texto={p.vista === 'sin_permiso' ? 'Hace falta permiso de cámara y micrófono' : 'La cámara no está lista'}
            >
              <Boton texto="Reintentar" etiqueta="Reintentar: preparar la cámara otra vez" variante="primario" onPress={p.onPrepararOtraVez} />
            </CajaSobreVideo>
          ) : null}
        </View>
      </View>

      <View style={[e.abajo, p.zonaAbajo]}>
        <Boton
          texto="Volver a preparar"
          icono="arrowl"
          variante="fantasma"
          ayuda="Pasa la pantalla a vertical, con el panel y la tira de escenas"
          desactivado={empezando}
          onPress={p.onVolverAPreparar}
          estilo={e.volver}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Transmisiones de la semana. ${p.transmision.detalle}: ${p.transmision.nombre}`}
          accessibilityHint="Abre la lista para elegir otra"
          accessibilityState={{ disabled: empezando }}
          disabled={empezando}
          onPress={p.onVerSemana}
          style={({ pressed }) => [e.selector, pressed && e.apretado, empezando && e.apagado]}
        >
          <Icono nombre="calendar" color={t.tinta} />
          <View style={e.selectorTextos}>
            <Text style={e.selectorDetalle} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {p.transmision.detalle}
            </Text>
            <Text style={e.selectorNombre} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {p.transmision.nombre}
            </Text>
          </View>
          <Icono nombre="chev" color={t.tinta} tamano={16} />
        </Pressable>
      </View>

      <View style={[e.columna, p.zonaPanel]} pointerEvents="box-none">
        {listaALaVista ? (
          // Opaca y con todo el alto del panel: lo de atrás no se ve ni se puede tocar.
          <View style={e.tapa}>
            <View style={[e.tarjeta, empezando && e.tenue]}>
              <View style={e.cabeza}>
                <Text style={e.ceja} accessibilityRole="header">
                  ANTES DE SALIR AL AIRE
                </Text>
                <Text style={[e.resumen, hayAviso && e.filaAviso]} accessibilityLiveRegion="polite">
                  {resumen}
                </Text>
              </View>
              <ScrollView>
                {filas.map((f, i) => (
                  <Fila key={f.titulo} {...f} primera={i === 0} />
                ))}
                <Fila
                  icono="caption"
                  titulo="Datos y rótulos"
                  detalle={p.datos ?? 'Revísalos o complétalos aquí'}
                  estado={p.faltanDatos ? 'aviso' : 'sin_dato'}
                  boton={{ texto: 'Ver', etiqueta: 'Ver los datos y los rótulos', fantasma: true, desactivado: empezando, onPress: () => p.onDatos(true) }}
                />
              </ScrollView>
            </View>
          </View>
        ) : (
          <View style={e.hueco} pointerEvents="none" />
        )}
        <View style={e.pie}>
          {listaALaVista ? null : <Boton texto="Ver la lista" icono="arrowl" grande onPress={() => p.onDatos(false)} estilo={e.verLista} />}
          {empezando ? (
            <Boton key="cancelar" texto="Cancelar" etiqueta="Cancelar el inicio" icono="x" grande onPress={sinDobleToque(p.onCancelar)} estilo={e.accion} />
          ) : (
            <Boton
              key="iniciar"
              variante="vivo"
              grande
              etiqueta="Iniciar transmisión"
              ayuda={puede ? 'Empieza con la escena Inicio' : motivo}
              desactivado={!puede}
              onPress={sinDobleToque(p.onIniciar)}
              estilo={e.accion}
            >
              <View style={e.iniciar}>
                <View style={e.punto} />
                <View style={e.encoge}>
                  <Text style={e.iniciarTexto} maxFontSizeMultiplier={1.3}>
                    Iniciar transmisión
                  </Text>
                  {puede ? null : (
                    <Text style={e.iniciarMotivo} maxFontSizeMultiplier={1.3}>
                      {motivo}
                    </Text>
                  )}
                </View>
              </View>
            </Boton>
          )}
        </View>
      </View>
    </View>
  );
}

const usarEstilos = crearEstilos((t) =>
  StyleSheet.create({
    sobreVista: { position: 'absolute' },
    etiqueta: {
      position: 'absolute',
      top: 16,
      right: 16,
      maxWidth: '90%',
      fontFamily: F.negrita,
      fontSize: 11,
      lineHeight: 16,
      letterSpacing: 0.9,
      paddingVertical: 4,
      paddingHorizontal: 9,
      borderRadius: 4,
      overflow: 'hidden',
      backgroundColor: SOBRE.fondoFirme,
      color: SOBRE.texto,
    },
    velo: {
      position: 'absolute',
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: SOBRE.fondoFirme,
    },
    veloTitulo: { fontFamily: F.negrita, fontSize: 32, lineHeight: 40, color: SOBRE.texto },
    veloTexto: { fontFamily: F.regular, fontSize: 12, lineHeight: 17, color: SOBRE.texto, textAlign: 'center' },
    avisos: { position: 'absolute', left: 16, right: 16, bottom: 16, gap: 6, alignItems: 'flex-start' },

    abajo: { position: 'absolute', flexDirection: 'row', gap: 8, minHeight: M.abajoAlto },
    volver: { paddingLeft: 4, paddingRight: 8, flexShrink: 1, maxWidth: '44%' },
    selector: {
      flex: 1.5,
      minWidth: 0,
      minHeight: 44,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: t.linea2,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 11,
    },
    apretado: { transform: [{ scale: 0.97 }] },
    apagado: { opacity: 0.45 },
    selectorTextos: { flex: 1 },
    selectorDetalle: { fontFamily: F.semi, fontSize: 11, lineHeight: 14, color: t.suave },
    selectorNombre: { fontFamily: F.semi, fontSize: 15, lineHeight: 19, color: t.tinta },

    columna: { position: 'absolute', gap: INICIAR_HUECO },
    // Tapa también el hueco de encima del botón.
    tapa: { flex: 1, backgroundColor: t.fondo, marginBottom: -INICIAR_HUECO, paddingBottom: INICIAR_HUECO },
    hueco: { flex: 1 },
    tarjeta: {
      flex: 1,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.linea,
      backgroundColor: t.superficie,
      paddingTop: 10,
      paddingBottom: 2,
      paddingLeft: 14,
      paddingRight: 12,
    },
    tenue: { opacity: 0.6 },
    cabeza: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingBottom: 4 },
    ceja: { flexShrink: 1, fontFamily: F.negrita, fontSize: 11, lineHeight: 16, letterSpacing: 0.9, color: t.suave },
    resumen: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: t.suave },
    fila: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, paddingVertical: 3 },
    filaConBoton: { paddingVertical: 1 },
    filaRaya: { borderTopWidth: 1, borderTopColor: t.linea },
    filaTextos: { flex: 1 },
    filaTitulo: { fontFamily: F.semi, fontSize: 13, lineHeight: 17, color: t.tinta },
    filaDetalle: { fontFamily: F.regular, fontSize: 12, lineHeight: 15, color: t.suave },
    filaAviso: { fontFamily: F.semi, color: t.aviso },
    filaBoton: { paddingHorizontal: 14 },

    pie: { flexDirection: 'row', gap: 8, minHeight: INICIAR_ALTO, backgroundColor: t.fondo },
    accion: { flex: 1, minHeight: INICIAR_ALTO },
    verLista: { minHeight: INICIAR_ALTO, paddingHorizontal: 12 },
    iniciar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    encoge: { flexShrink: 1 },
    punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFFFFF' },
    iniciarTexto: { fontFamily: F.negrita, fontSize: 17, lineHeight: 22, color: '#FFFFFF' },
    iniciarMotivo: { fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: '#FFFFFF' },
  }),
);
