// La app de transmisión (Tarea 8): Antes de iniciar, En vivo, ¿Terminar? y Ajustes.
// Tarea 9c: abre en Preparar, en vertical; «Listo» pasa a Antes de iniciar, en horizontal, y la
// orientación queda fija en horizontal durante toda la transmisión (src/estado/orientacion.ts).
// La vista previa y el panel quedan montados siempre, en el mismo lugar del árbol: al girar solo
// cambian de lugar y tamaño, así el panel y la cámara no se recargan. Las pantallas cambian solo
// lo que va encima y alrededor de la vista previa.
// Iniciar, cancelar y terminar los maneja el orquestador (src/estado/orquestador.ts, con tests).
// La clave nunca se muestra ni se registra: solo pasa de Ajustes a iniciar().
import { useFonts } from 'expo-font';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Network from 'expo-network';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, PermissionsAndroid, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

import {
  VistaTransmisor,
  abrirNoMolestar,
  abrirRegistro,
  actualizarEstado,
  anotarRegistro,
  fijarBitrate,
  fijarBrillo,
  cerrarRegistro,
  addServicioListener,
  medir,
  medirAvisos,
  noMolestarActivo,
  addEstadoListener,
  addYoutubeListener,
  cambiarEscena,
  estadoCopia,
  fijarEnVivo,
  fijarEstiloFinal,
  fijarTransicion,
  fijarOrientacion,
  fijarParroquia,
  recargarEscenas,
  iniciar,
  ponerZoom,
  silenciarMicrofono,
  prepararVista,
  rangoZoom,
  terminar,
} from './modules/transmisor';
import BarraSuperior from './src/componentes/BarraSuperior';
import ColumnaPanel, { type PanelRef } from './src/componentes/ColumnaPanel';
import ControlesCamara from './src/componentes/ControlesCamara';
import { FUENTES } from './src/componentes/tema';
import { useApariencia } from './src/componentes/temaApp';
import { validar, type Calidad } from './src/ajustes/ajustes';
import { BAJO, SISTEMA, crearAtenuador } from './src/estado/brillo';
import { KBPS, escalonPedido, siguienteEscalon, type Escalon } from './src/estado/termico';
import { ajustesParroquia, leerAjustesDe } from './src/ajustes/ajustesParroquia';
import { alCambiarAjustes } from './src/ajustes/descarga';
import { controlSesion } from './src/sesion/control';
import { avisosActivos, conexionParaAvisos } from './src/avisos/avisos';
import { alCambiarPaginas, textoCopia } from './src/copias/copias';
import { useZonas } from './src/componentes/useZonas';
import { armarLugares, lugaresCompletos, panelConBoton } from './src/estado/lugares';
import { leerEnPanel, lineaTransmision, mismaEnPanel, sigueElegida, textoFaltan, type Elegida, type EnPanel } from './src/estado/elegida';
import { leerBateria } from './src/estado/bateria';
import { aHayRed } from './src/estado/red';
import {
  accionRegistro,
  crearRegistrador,
  medidaDesde,
  type Medida,
  type UltimoDePantalla,
} from './src/registro/registro';
import { crearOrquestador, type Orquestador, type RespuestaVivo, type VivoVisible } from './src/estado/orquestador';
import { crearClienteFacebook, type ClienteFacebook, type Destinos, type EstadoVivo } from './src/facebook/cliente';
import { guardarElecciones, leerElecciones } from './src/facebook/elecciones';
import { chipsFacebook, crearVivoFacebook, extrasElegidos, resumenTira } from './src/facebook/vivo';
import { ESPERA_GIRO_MS, giroPara, listoTrasCambio, orientacionPara, pantallaPara, pantallaVisible } from './src/estado/orientacion';
import type { Escena, EstadoTransmision } from './src/estado/transmision';
import { almacenReportes } from './src/reportes/almacen';
import { subidaReportes } from './src/reportes/enApp';
import { leerPanelVisto, type PanelVisto } from './src/reportes/panel';
import { crearSeguidor } from './src/reportes/seguir';
import { limitarZoom, rangoValido, type RangoZoom } from './src/estado/zoom';
import AntesDeIniciar, { type EstadoVista } from './src/pantallas/AntesDeIniciar';
import Ajustes from './src/pantallas/Ajustes';
import ConfirmarTerminar from './src/pantallas/ConfirmarTerminar';
import ElegirPaginas from './src/pantallas/ElegirPaginas';
import { leerFacebook, textosVivo, type TextosVivo } from './src/facebook/textos';
import EnVivo from './src/pantallas/EnVivo';
import FacebookCerro from './src/pantallas/FacebookCerro';
import ResumenFinal, { resumenALaVista } from './src/pantallas/ResumenFinal';
import ElegirTransmision from './src/pantallas/semana/ElegirTransmision';
import { almacenSemana } from './src/semana/almacen';
import { SEMANA, TIPOS_COMUNES, type TipoCampos } from './src/semana/nucleo';
import { avisoBorrada, avisoPendiente, avisoSemana } from './src/semana/avisos';
import { resumenSemana, TEXTOS_SEMANA } from './src/semana/textos';
import { itemsHasta, transmisionNueva, uuid, type ItemApp } from './src/semana/pendientes';
import { fechaLocal } from './src/semana/sincronizar';
import { crearSeguimiento, scriptEditar, scriptUsar } from './src/semana/usar';
import PrepararVertical from './src/pantallas/PrepararVertical';
import PantallaControlObs from './src/pantallas/obs/PantallaControlObs';
import { SCRIPT_AGREGADA, SCRIPT_EN_USO, SCRIPT_ESCENA, SCRIPT_GUARDADA, SCRIPT_SUELTA, type MensajeAgregar, type ModoPanel, SCRIPT_INICIAR_TRANSMISION, SCRIPT_IR_A_EN_VIVO, SCRIPT_IR_A_PREPARAR, SCRIPT_DESPLEGADO } from './src/puente/puente';
import { guardiaEnVivo } from './src/sesion/guardia';
import type { Cuenta, ParroquiaApp } from './src/sesion/tipos';
import { limpiezas, type Momento } from './src/sincronizar/sincronizar';


const AVISO_ESCENA = 'No se pudo cambiar la escena.';
const AVISO_CAMARA_LISTA = 'La cámara se volvió a preparar. Ya puedes transmitir.';
const AVISO_PARROQUIA = 'No se pudo preparar la parroquia.';

const ESPERA_TRANSICION_MS = 900;

const enAire = (e: EstadoTransmision): boolean =>
  e.fase === 'iniciando' || e.fase === 'en_vivo' || e.fase === 'reconectando' || e.fase === 'terminando';

// Con la pantalla encendida mientras se transmite (Tarea 9).
const ETIQUETA_DESPIERTA = 'transmision';
// Cada cuánto se leen el estado térmico y la temperatura para los avisos.
const MEDIR_AVISOS_MS = 10_000;

async function pedirPermisos(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  // Notificaciones (Android 13 o más): para la notificación fija del servicio en primer plano.
  // Si se niega, la transmisión sigue igual; solo no se ve la notificación.
  const conAviso = typeof Platform.Version === 'number' && Platform.Version >= 33;
  const r = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.CAMERA,
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ...(conAviso ? [PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS] : []),
  ]);
  return (
    r[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED &&
    r[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED
  );
}

// Lo que el orquestador le pide a la pantalla. App lo vuelve a llenar en cada render.
const pantalla = {
  alArrancar: () => {},
  abrirAjustes: () => {},
  avisar: (_m: string | null) => {},
  volverAPreparar: () => {},
  // Facebook directo (Tarea 9): sin cliente listo, null = se usa la clave fija como hoy.
  pedirVivo: async (): Promise<RespuestaVivo> => null,
  terminarVivo: async (_id: string): Promise<void> => {},
  estadoVivo: async (_id: string): Promise<EstadoVivo | null> => null,
  // Lo que se muestra del vivo en curso y el diálogo «Facebook cerró la transmisión» (Tarea 10).
  alFacebook: (_v: VivoVisible | null) => {},
  facebookCerro: () => {},
};

// Lo último que mandó el panel, para el reporte: solo vale para su parroquia.
let panelVisto: { slug: string; visto: PanelVisto } | null = null;

// El reporte de cada transmisión. Vive fuera de React: si App se vuelve a montar al aire, sigue el mismo.
const seguidor = crearSeguidor({
  almacen: almacenReportes,
  identidad() {
    const { parroquia, cuenta } = controlSesion.tienda.obtener();
    return parroquia && cuenta ? { parroquiaId: parroquia.id, usuarioId: cuenta.usuarioId, transmitio: cuenta.nombre } : null;
  },
  panel: () => (panelVisto?.slug === controlSesion.tienda.obtener().parroquia?.slug ? (panelVisto?.visto ?? null) : null),
  nuevoId: uuid,
  ahora: () => new Date(),
});

const orq: Orquestador = crearOrquestador({
  // Los ajustes efectivos de la parroquia elegida (plan 3c): rechaza si no hay parroquia.
  leerAjustes: () => leerAjustesDe(controlSesion.tienda.obtener().parroquia),
  cambiarEscena,
  // urlYoutube: '' = solo Facebook. La URL lleva la clave de YouTube: no se guarda ni se muestra.
  iniciar: (servidor, clave, urlYoutube) => iniciar(servidor, clave, urlYoutube),
  // La URL de YouTube de la parroquia elegida, o '' si no hay clave o el interruptor está apagado.
  async leerYoutube() {
    const parroquia = controlSesion.tienda.obtener().parroquia;
    return parroquia ? (await ajustesParroquia.leerYoutube(parroquia.slug)).url : '';
  },
  terminar,
  alArrancar: () => pantalla.alArrancar(),
  abrirAjustes: () => pantalla.abrirAjustes(),
  avisar: (m) => pantalla.avisar(m),
  volverAPreparar: () => pantalla.volverAPreparar(),
  pedirVivo: () => pantalla.pedirVivo(),
  terminarVivo: (id) => pantalla.terminarVivo(id),
  estadoVivo: (id) => pantalla.estadoVivo(id),
  alFacebook: (v) => pantalla.alFacebook(v),
  facebookCerro: () => pantalla.facebookCerro(),
  alPaso: seguidor.alPaso,
  alRespaldo: seguidor.alRespaldo,
});
const tienda = orq.tienda;
// Cerrar sesión con un arranque o un vivo guardado: se cancela y se cierra el vivo (Tarea 10).
limpiezas.registrar('vivo-facebook', async () => orq.alLimpiarCuenta());
limpiezas.registrar('seguir-reporte', async (a) => seguidor.soltar(a.tipo === 'parroquia' ? a.parroquia.id : undefined));

// Lo último que se sabe de la batería y la subida, para el registro de rendimiento.
// App lo actualiza en cada render; el registrador lo lee cada 30 s. Nunca lleva la clave.
const ultimo: UltimoDePantalla = { bateria: null, cargando: null, mbps: null, kbpsPedido: null };

const registrador = crearRegistrador({
  // El armado de la muestra está en registro.ts, con tests (review M10).
  async medir(): Promise<Medida> {
    const m = medidaDesde(tienda.obtener(), await medir(), ultimo, new Date());
    seguidor.alMedida(m);
    return m;
  },
  abrir: abrirRegistro,
  anotar: anotarRegistro,
  cerrar: cerrarRegistro,
  ahora: () => new Date(),
});


/**
 * La app de transmisión de una parroquia (plan 3a, Tarea 16). La monta src/Raiz.tsx en la fase
 * `lista`. La parroquia se fija en lo nativo antes de preparar la cámara; `onMomento` corre las
 * descargas ('antes-de-iniciar' y 'al-terminar').
 */
export default function App(p: {
  parroquia: ParroquiaApp;
  cuenta: Cuenta | null;
  cantidadParroquias: number;
  origen: string;
  onMomento(m: Momento): void | Promise<unknown>;
  onCambiarParroquia(): void;
  onCerrarSesion(): Promise<{ error?: 'en-vivo' }>;
  /** La portada de src/Raiz.tsx todavía tapa la app: no se abre ningún Modal. */
  conPortada: boolean;
  /** El panel cargó: la portada ya puede irse. */
  onPanelCargado(): void;
}) {
  const slug = p.parroquia.slug;
  const { tema, colores } = useApariencia();
  const [fuentesListas, errorFuentes] = useFonts(FUENTES);
  const listo = fuentesListas || errorFuentes !== null;
  const estado = useSyncExternalStore(tienda.suscribir, tienda.obtener);

  const [enAjustes, setEnAjustes] = useState(false);
  // El control del OBS de la PC, encima de Preparar. Mientras está abierto no hay vista previa: suelta la cámara.
  const [enControl, setEnControl] = useState(false);
  // La parroquia elegida, fijada en lo nativo (capa y copias) antes de la cámara (recon D6).
  const [parroquiaLista, setParroquiaLista] = useState(false);
  // Cada vez que cambian las páginas de la copia, el panel se vuelve a montar.
  const [recargas, setRecargas] = useState(0);
  const [textoDeCopia, setTextoDeCopia] = useState<string>(() => textoCopia(null, new Date()));
  const [conPatrono, setConPatrono] = useState(true);
  const [confirmar, setConfirmar] = useState(false);
  const [vista, setVista] = useState<EstadoVista>('preparando');
  const [claveLista, setClaveLista] = useState<boolean | null>(null);
  // Con la clave bien, lo que está mal es el servidor: la pantalla no tiene que decir que falta la clave.
  const [faltaServidor, setFaltaServidor] = useState(false);
  // YouTube (Tarea 8): si la parroquia dejó clave (`hay`) y si este celular la usa (`encendido`).
  const [ajusteYoutube, setAjusteYoutube] = useState<{ hay: boolean; encendido: boolean } | null>(null);
  const leerAjusteYoutube = useCallback(async (s: string) => {
    try {
      const y = await ajustesParroquia.leerYoutube(s);
      setAjusteYoutube({ hay: y.hay, encendido: y.encendido });
    } catch {
      setAjusteYoutube(null); // sin dato, la fila no aparece y sale solo a Facebook
    }
  }, []);
  const cambiarYoutube = useCallback(
    (encendido: boolean) => {
      setAjusteYoutube((a) => (a ? { ...a, encendido } : a));
      ajustesParroquia.ponerYoutube(slugRef.current, encendido).catch(() => void leerAjusteYoutube(slugRef.current));
    },
    [leerAjusteYoutube],
  );
  // La parroquia cambió su clave y este celular tenía la suya: se usa la nueva y se avisa.
  const [claveNueva, setClaveNueva] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [avisoEscena, setAvisoEscena] = useState<string | null>(null);
  // El error del estado que ya quedó resuelto (la cámara se volvió a preparar sola): no se muestra.
  const [errorSuperado, setErrorSuperado] = useState<string | null>(null);
  const [mbps, setMbps] = useState<number | null>(null);
  // Para los avisos (Tarea 9).
  const [bateria, setBateria] = useState<number | null>(null);
  const [cargando, setCargando] = useState<boolean | null>(null);
  const [termico, setTermico] = useState<number | null>(null);
  const [temperatura, setTemperatura] = useState<number | null>(null);
  const [fpsVideo, setFpsVideo] = useState<number | null>(null);
  // Zoom y pantalla completa (Tarea 9g).
  const [rangoDeZoom, setRangoDeZoom] = useState<RangoZoom | null>(null);
  const [zoom, setZoom] = useState(1);
  // Micrófono silenciado al aire (2026-11-27). Al dejar el aire el nativo lo vuelve a abrir.
  const [silenciado, setSilenciado] = useState(false);
  const [completa, setCompleta] = useState(false);
  const [hayRed, setHayRed] = useState(true);
  const [tipoRed, setTipoRed] = useState<string | null>(null);
  const [noMolestar, setNoMolestar] = useState<boolean | null>(null);
  const [calidad, setCalidad] = useState<Calidad | undefined>(undefined);
  // Si el servicio en primer plano no arrancó (review M4): se muestra hasta el próximo arranque.
  const [avisoServicio, setAvisoServicio] = useState<string | null>(null);
  useEffect(() => {
    ultimo.bateria = bateria;
    ultimo.cargando = cargando;
    ultimo.mbps = mbps;
  }, [bateria, cargando, mbps]);

  // Preparar (vertical) o Antes de iniciar (horizontal): «Listo» y «‹ Volver a preparar» (Tarea 9c).
  const [listoParaIniciar, setListoParaIniciar] = useState(false);
  const listoRef = useRef(listoParaIniciar);
  listoRef.current = listoParaIniciar;
  const faseAnterior = useRef(estado.fase);
  useEffect(() => {
    const antes = faseAnterior.current;
    faseAnterior.current = estado.fase;
    setListoParaIniciar((l) => listoTrasCambio(l, antes, estado.fase));
  }, [estado.fase]);
  const pantallaActual = pantallaPara(estado.fase, listoParaIniciar);
  const orientacion = orientacionPara(pantallaActual);
  // En el control de OBS la pantalla sigue el giro del celular; en lo demás queda fija.
  const controlAbierto = enControl && !enAire(estado);
  const giro = giroPara(pantallaActual, enControl, enAire(estado));
  useEffect(() => {
    fijarOrientacion(giro).catch(() => undefined);
  }, [giro]);
  // La escena que se mira en Preparar. Empieza en Inicio, como el lienzo.
  const [escenaPrevia, setEscenaPrevia] = useState<Escena>('inicio');
  const ventana = useWindowDimensions();
  // Barra de estado, recorte y navegación (Tareas 9c y 9i): el nativo avisa cada cambio.
  const zonas = useZonas();
  // Memoizado: si no, cada tic del reloj arma objetos nuevos y los componentes memoizados se redibujan igual.
  // Preparar, parado: al deslizar el panel, la vista previa y las escenas se pliegan y le dejan el lugar.
  const [plegadoPedido, setPlegadoPedido] = useState(false);
  // Nunca plegada fuera de Preparar ni sin la cámara lista (más abajo: tampoco con un aviso a la vista).
  const plegado = plegadoPedido && pantallaActual === 'preparar' && vista === 'lista';
  const lugaresNormales = useMemo(() => armarLugares(ventana.width, ventana.height, zonas, plegado), [ventana.width, ventana.height, zonas, plegado]);
  // Mientras gira, la ventana todavía tiene la forma vieja: las pantallas se ponen al terminar.
  const formaLista = lugaresNormales.vertical === (orientacion === 'vertical');
  // Si la ventana no gira en 1,5 s (fijarOrientacion falló o el sistema no hizo caso), la pantalla se
  // muestra igual, según la forma real de la ventana, en vez de quedar vacía (review m3 de la 9c).
  // Se anota para qué orientación venció la espera: un pedido nuevo vuelve a esperar.
  const [giroVencidoPara, setGiroVencidoPara] = useState<string | null>(null);
  useEffect(() => {
    if (formaLista || controlAbierto) return;
    const t = setTimeout(() => setGiroVencidoPara(orientacion), ESPERA_GIRO_MS);
    return () => clearTimeout(t);
  }, [formaLista, orientacion, controlAbierto]);
  // Debajo del control de OBS queda la pantalla de siempre, tapada: que el celular gire no la cambia.
  const visible = controlAbierto ? pantallaActual : pantallaVisible(pantallaActual, lugaresNormales.vertical, giroVencidoPara === orientacion);

  const panelRef = useRef<PanelRef | null>(null);
  // Calidad y micrófono con que se preparó la vista por última vez (null: hay que preparar).
  const preparadaCon = useRef<string | null>(null);
  const preparandoAhora = useRef(false);
  // Llegaron ajustes nuevos mientras se preparaba: se vuelve a preparar al terminar (Decisión 14).
  const prepararDespues = useRef(false);
  const slugRef = useRef(slug);
  slugRef.current = slug;

  // Facebook directo (Tarea 9). El título del vivo sale del tipo de la transmisión elegida y la
  // parroquia, p. ej. «Misa dominical · Inmaculada Concepción»; sin elección, «Transmisión · parroquia».
  // Título y descripción del vivo: lo guardado en la plataforma (datos.facebook) y, si se cambió en la
  // hoja, lo editado, que vale solo para esta transmisión.
  const [tipoElegido, setTipoElegido] = useState<string | null>(null);
  const [guardadoFb, setGuardadoFb] = useState<TextosVivo>({ titulo: '', descripcion: '' });
  const [textosEditados, setTextosEditados] = useState<TextosVivo | null>(null);
  const textosActuales = textosVivo({ guardado: guardadoFb, tipo: tipoElegido, parroquia: p.parroquia.nombre, editado: textosEditados });
  const textosRef = useRef(textosActuales);
  textosRef.current = textosActuales;
  const clienteFacebook = useMemo((): ClienteFacebook | null => {
    try {
      return crearClienteFacebook({ origen: p.origen, slug, sesion: controlSesion.sesion });
    } catch {
      return null; // origen o slug inválidos: sin Facebook directo, se usa la clave fija
    }
  }, [p.origen, slug]);
  const vivoFacebook = useMemo(() => {
    if (!clienteFacebook) {
      return {
        pedirVivo: async (): Promise<RespuestaVivo> => null,
        terminarVivo: async (_id: string) => {},
        estadoVivo: async (_id: string): Promise<EstadoVivo | null> => null,
      };
    }
    return crearVivoFacebook({
      cliente: clienteFacebook,
      textos: () => textosRef.current,
      elecciones: () => leerElecciones(slug),
    });
  }, [clienteFacebook, slug]);

  // Dónde sale en Facebook (Tarea 10): los destinos de la plataforma y las casillas guardadas.
  // Se leen cada vez que se muestra Antes de iniciar; si fallan, no hay tira y se usa la clave fija.
  const [destinosFb, setDestinosFb] = useState<Destinos | null>(null);
  const [eleccionesFb, setEleccionesFb] = useState<string[] | null>(null);
  const [paginasAbiertas, setPaginasAbiertas] = useState(false);
  const [cerroFb, setCerroFb] = useState(false);
  const sigueLaMisma = useRef(false);
  const [vivoFb, setVivoFb] = useState<VivoVisible | null>(null);
  useEffect(() => {
    setDestinosFb(null);
    setEleccionesFb(null);
  }, [slug]);
  const enAntes = visible === 'antes';
  useEffect(() => {
    if (!enAntes || !clienteFacebook) return;
    let vigente = true;
    void (async () => {
      const [d, e] = await Promise.all([clienteFacebook.destinos().catch(() => null), leerElecciones(slug)]);
      if (!vigente) return;
      setDestinosFb(d !== null && d.ok ? d.valor : null);
      setEleccionesFb(e);
    })();
    return () => {
      vigente = false;
    };
  }, [enAntes, clienteFacebook, slug]);

  // Plan 3b: «Elegir transmisión» sobre Antes de iniciar, y el seguimiento de la que está en uso.
  // Nada de esto corre en vivo: la capa solo se ve en 'antes' y el seguimiento guarda en el celular.
  const [eleccion, setEleccion] = useState<'pendiente' | 'hecha'>('pendiente');
  const [semana, setSemana] = useState<{ items: ItemApp[]; tipos: TipoCampos[]; bajadaEn: string | null; hoy: string }>(
    () => ({ items: [], tipos: TIPOS_COMUNES, bajadaEn: null, hoy: fechaLocal(new Date()) }),
  );
  // En Preparar la lista se abre tocando la tarjeta, no sola.
  const [semanaAbierta, setSemanaAbierta] = useState(false);
  useEffect(() => {
    if (visible !== 'preparar') setSemanaAbierta(false);
  }, [visible, slug]);
  const seguimiento = useMemo(
    () =>
      crearSeguimiento({
        guardar: async (pe) => {
          await almacenSemana.guardarPendiente(slug, pe);
          avisoPendiente.avisar(slug);
        },
        alSoltar: () => panelRef.current?.inyectar(SCRIPT_SUELTA),
        alGuardar: (ok) => panelRef.current?.inyectar(SCRIPT_GUARDADA(ok)),
      }),
    [slug],
  );
  useEffect(() => () => seguimiento.soltar(), [seguimiento]);
  // La borraron en la web: los cambios siguientes quedan solo en el panel.
  useEffect(
    () =>
      avisoBorrada.escuchar((s, clave) => {
        if (s !== slug || seguimiento.enUso() !== clave) return;
        seguimiento.soltar();
        panelRef.current?.inyectar(SCRIPT_SUELTA);
      }),
    [slug, seguimiento],
  );
  useEffect(() => {
    setEleccion('pendiente');
    setTipoElegido(null);
    setGuardadoFb({ titulo: '', descripcion: '' });
    setTextosEditados(null);
  }, [slug]);
  // La transmisión puesta en el panel (la barra y Antes de iniciar): sale de su estado, no de lo que se eligió.
  const [elegida, setElegida] = useState<Elegida | null>(null);
  const [enPanel, setEnPanel] = useState<EnPanel | null>(null);
  const jsonPanel = useRef<string | null>(null);
  const tiposRef = useRef(semana.tipos);
  tiposRef.current = semana.tipos;
  const leerPanel = useCallback(() => {
    if (jsonPanel.current === null) return;
    const nuevo = leerEnPanel(jsonPanel.current, tiposRef.current);
    setEnPanel((v) => (mismaEnPanel(v, nuevo) ? v : nuevo));
    const visto = leerPanelVisto(jsonPanel.current, tiposRef.current);
    if (visto === null) return;
    panelVisto = { slug: slugRef.current, visto };
    seguidor.alPanel(visto);
  }, []);
  useEffect(leerPanel, [semana.tipos, leerPanel]);
  useEffect(() => {
    jsonPanel.current = null;
    setElegida(null);
    setEnPanel(null);
  }, [slug]);
  // En Antes de iniciar, el panel (los datos) a la vista en vez de la lista que lo tapa.
  const [datosALaVista, setDatosALaVista] = useState(false);
  useEffect(() => {
    if (!enAntes) setDatosALaVista(false);
  }, [enAntes]);
  const releerSemana = useCallback(async () => {
    const hoy = fechaLocal(new Date());
    try {
      const cache = await almacenSemana.leerCache(slug);
      if (slugRef.current !== slug) return;
      const pendientes = await almacenSemana.leerPendientes(slug);
      if (slugRef.current !== slug) return;
      setSemana({
        items: itemsHasta(hoy, cache ?? { fijas: [], series: [], transmisiones: [] }, pendientes),
        tipos: cache ? SEMANA.tiposDisponibles(TIPOS_COMUNES, cache.tipos) : TIPOS_COMUNES,
        bajadaEn: cache ? cache.bajadaEn : null,
        hoy,
      });
    } catch {
      console.warn('semana: no se pudo leer');
    }
  }, [slug]);
  // Se subió o se bajó algo mientras tanto.
  useEffect(
    () =>
      avisoSemana.escuchar((s) => {
        if (s === slug) void releerSemana();
      }),
    [slug, releerSemana],
  );
  const ultimaAgregada = useRef({ firma: '', cuando: 0 });
  // «Agregar a la semana»: lo que está en el panel pasa a ser una transmisión de ese día, y queda en uso.
  const agregarALaSemana = useCallback(
    async (m: MensajeAgregar) => {
      let ok = false;
      let sinTipo = false;
      try {
        // El panel deja de esperar a los 5 s y se puede volver a tocar: la misma no se agrega dos veces.
        const firma = JSON.stringify([slug, m.fecha, m.hora, m.json]);
        if (firma === ultimaAgregada.current.firma && Date.now() - ultimaAgregada.current.cuando < 60_000) {
          panelRef.current?.inyectar(SCRIPT_AGREGADA(true));
          return;
        }
        const estado = JSON.parse(m.json) as Record<string, unknown> | null;
        const tipo = estado && typeof estado.tipo === 'string' ? SEMANA.tipoDeClave(tiposRef.current, estado.tipo) : null;
        sinTipo = !tipo;
        if (tipo) {
          const { item, pendiente } = transmisionNueva(
            { fecha: m.fecha, hora: m.hora, tipo: tipo.clave, datos: SEMANA.datosDeEstado(estado, tipo) },
            new Date(),
          );
          await almacenSemana.guardarPendiente(slug, pendiente);
          ultimaAgregada.current = { firma, cuando: Date.now() };
          if (slugRef.current !== slug) return;
          seguimiento.tomar(item, tipo, estado);
          setTipoElegido(tipo.nombre);
          setElegida({ tipo: tipo.clave, hora: m.hora, fecha: m.fecha });
          // Lo de Facebook era de la transmisión anterior.
          setGuardadoFb({ titulo: '', descripcion: '' });
          setTextosEditados(null);
          avisoPendiente.avisar(slug);
          ok = true;
        }
      } catch {
        console.warn('semana: no se pudo agregar');
      }
      panelRef.current?.inyectar(SCRIPT_AGREGADA(ok, sinTipo ? 'tipo' : undefined));
      if (ok) await releerSemana();
    },
    [slug, seguimiento, releerSemana],
  );
  const alEstadoPanel = useCallback(
    (json: string) => {
      actualizarEstado(json);
      seguimiento.alEstado(json);
      jsonPanel.current = json;
      leerPanel();
    },
    [seguimiento, leerPanel],
  );
  const usarTransmision = useCallback(
    (item: ItemApp, editar: boolean) => {
      const tipo = SEMANA.tipoDeClave(semana.tipos, item.tipo);
      if (!tipo) return;
      const parche = SEMANA.parcheDePanel(item, tipo);
      panelRef.current?.inyectar(SCRIPT_EN_USO);
      panelRef.current?.inyectar(editar ? scriptEditar(slug, parche) : scriptUsar(slug, parche));
      seguimiento.usar(item, tipo);
      setTipoElegido(tipo.nombre);
      setElegida({ tipo: tipo.clave, hora: item.hora, fecha: item.fecha });
      // «Editar» lleva a los campos del panel: la lista que lo tapa se quita. En Preparar el panel ya se ve.
      setDatosALaVista(editar && enAntes);
      setSemanaAbierta(false);
      setGuardadoFb(leerFacebook(item.datos));
      setTextosEditados(null);
      setEleccion('hecha');
    },
    [semana.tipos, slug, seguimiento, enAntes],
  );

  const alAire = enAire(estado);

  // Pantalla completa (Tarea 9g): solo al aire y acostado. La vista previa ocupa la pantalla en
  // 16:9; el panel queda montado pero fuera de la pantalla, así no se recarga.
  const enCompleta = completa && visible === 'aire' && estado.fase !== 'iniciando' && !lugaresNormales.vertical;
  // «Empezando…»: es la pantalla Antes de iniciar, apagada, con «Cancelar».
  const empezando = visible === 'aire' && estado.fase === 'iniciando';
  const conDatos = visible === 'antes' && datosALaVista;
  const lugares = useMemo(
    () => (enCompleta ? lugaresCompletos(ventana.width, ventana.height, zonas, lugaresNormales) : lugaresNormales),
    [enCompleta, ventana.width, ventana.height, zonas, lugaresNormales],
  );
  const zonaPanel = useMemo(() => (conDatos ? panelConBoton(lugares.panel) : lugares.panel), [conDatos, lugares.panel]);
  // Estilo de la columna del panel: estable entre tics (un objeto nuevo cada vez rompería el React.memo).
  const estiloPanel = useMemo(() => ({ width: zonaPanel.width, height: zonaPanel.height }), [zonaPanel]);
  // Tapado por la lista, o fuera de la pantalla: TalkBack no tiene que llegar.
  const panelOculto = (visible === 'antes' && !conDatos) || empezando || enCompleta;

  // Al dejar el aire: el zoom vuelve a 1× (el nativo también lo hace) y se sale de pantalla completa.
  // Al terminar un vivo, lo editado en la hoja se olvida: valía solo para esa transmisión.
  const estuvoAlAire = useRef(false);
  useEffect(() => {
    if (estuvoAlAire.current && !alAire) setTextosEditados(null);
    estuvoAlAire.current = alAire;
  }, [alAire]);
  useEffect(() => {
    if (!alAire) {
      setCompleta(false);
      setZoom(1);
      setSilenciado(false);
      return;
    }
    rangoZoom().then(
      (r) => {
        const v = rangoValido(r);
        setRangoDeZoom(v);
        if (v) setZoom(limitarZoom(1, v));
      },
      () => setRangoDeZoom(null),
    );
  }, [alAire]);

  // Brillo bajo al aire (Tarea 3): a los 30 s sin tocar baja. Mientras está atenuada se dibuja una
  // vista transparente sobre todo (más abajo): al ser una vista nativa encima del WebView del panel,
  // el toque que despierta no llega a ningún botón ni a la página; responder desde JS no alcanza,
  // porque el WebView maneja los toques por su cuenta. El toque en esa vista sube hasta el
  // onTouchStart de la raíz, que llama a tocar() y despierta. Ese mismo onTouchStart reinicia la
  // espera con cualquier toque normal.
  const [atenuada, setAtenuada] = useState(false);
  // La vista de atenuada solo aparece cuando fijarBrillo(BAJO) salió bien: si falla, no se oscurece nada
  // y no tiene sentido tapar el panel. nivelPedido descarta un BAJO que resuelve tarde, después de despertar.
  const nivelPedido = useRef<number>(SISTEMA);
  const atenuador = useMemo(
    () =>
      crearAtenuador(
        (n) => {
          nivelPedido.current = n;
          fijarBrillo(n).then(
            () => {
              if (n === BAJO && nivelPedido.current === BAJO) setAtenuada(true);
            },
            () => undefined,
          );
        },
        (a) => {
          if (!a) setAtenuada(false);
        },
      ),
    [],
  );
  useEffect(() => atenuador.soltar, [atenuador]);
  useEffect(() => {
    atenuador.activar(alAire);
  }, [atenuador, alAire]);

  const cambiarZoom = useCallback((z: number) => {
    setZoom(z);
    ponerZoom(z).catch(() => undefined);
  }, []);
  // Solo cambia el botón si el nativo lo hizo: si falla, el botón no miente sobre el micrófono.
  const cambiarSilencio = useCallback((si: boolean) => {
    silenciarMicrofono(si).then(
      () => {
        setSilenciado(si);
        seguidor.alMicrofono(si);
      },
      () => undefined,
    );
  }, []);
  // En Preparar la capa muestra la escena elegida en la tira, solo para verla. En Antes de iniciar
  // muestra Cámara (para encuadrar). Al aire, las dos siguen la escena del estado.
  const escenaCapa: Escena = alAire ? estado.escena : (visible ?? pantallaActual) === 'preparar' ? escenaPrevia : 'camara';
  // El panel, en Preparar con la vista lista, es un ensayo: los rótulos se prueban en la vista previa. En Antes de
  // iniciar (o sin cámara) cree estar en Inicio, así no queda ningún rótulo encendido.
  const modoPanel: ModoPanel = alAire ? 'aire' : (visible ?? pantallaActual) === 'preparar' && vista === 'lista' ? 'ensayo' : 'antes';
  const escenaPanel: Escena = alAire ? estado.escena : modoPanel === 'ensayo' ? escenaPrevia : 'inicio';
  const scriptEscena = SCRIPT_ESCENA(escenaPanel, modoPanel);
  const scriptEscenaRef = useRef(scriptEscena);
  scriptEscenaRef.current = scriptEscena;
  const modoPanelRef = useRef(modoPanel);
  modoPanelRef.current = modoPanel;

  /** Prepara cámara y micrófono. Sin `forzar`, no hace nada si la calidad y el micrófono no cambiaron. Da true si quedó lista. */
  const preparar = useCallback(async (forzar: boolean): Promise<boolean> => {
    if (preparandoAhora.current) return false;
    preparandoAhora.current = true;
    try {
      if (!(await pedirPermisos())) {
        setVista('sin_permiso');
        return false;
      }
      const e = await ajustesParroquia.leerEfectivos(slugRef.current);
      const a = e.ajustes;
      setClaveNueva(e.claveNueva);
      // Estilo de la escena Producción (Tarea 9d). Si ya está cargada, el nativo la recarga.
      fijarEstiloFinal(a.estiloFinal).catch(() => undefined);
      fijarTransicion(e.transicion ?? null).catch(() => undefined);
      const v = validar(a);
      setClaveLista(v.ok);
      setFaltaServidor(!v.ok && v.campo === 'servidor');
      void leerAjusteYoutube(slugRef.current);
      setCalidad(a.calidad);
      const firma = `${a.calidad}|${a.microfono}`;
      if (!forzar && firma === preparadaCon.current) {
        setVista('lista');
        return true;
      }
      setVista('preparando');
      await prepararVista(a.calidad, a.microfono);
      preparadaCon.current = firma;
      setVista('lista');
      return true;
    } catch {
      preparadaCon.current = null;
      setVista('error');
      return false;
    } finally {
      preparandoAhora.current = false;
      if (prepararDespues.current) {
        prepararDespues.current = false;
        void prepararRef.current(false);
      }
    }
  }, []);
  const prepararRef = useRef(preparar);
  prepararRef.current = preparar;

  /** Vuelve a leer los ajustes después de una descarga (fuera del vivo, Decisión 14). */
  const refrescarAjustes = useCallback(async () => {
    try {
      const e = await ajustesParroquia.leerEfectivos(slug);
      const a = e.ajustes;
      fijarEstiloFinal(a.estiloFinal).catch(() => undefined);
      fijarTransicion(e.transicion ?? null).catch(() => undefined);
      const v = validar(a);
      setClaveLista(v.ok);
      setFaltaServidor(!v.ok && v.campo === 'servidor');
      void leerAjusteYoutube(slug);
      setCalidad(a.calidad);
      setClaveNueva(e.claveNueva);
      if (`${a.calidad}|${a.microfono}` !== preparadaCon.current) {
        if (preparandoAhora.current) prepararDespues.current = true;
        else void prepararRef.current(false);
      }
    } catch {
      // Si no se pueden leer, queda lo de antes; el orquestador lo vuelve a intentar al iniciar.
    }
  }, [slug, leerAjusteYoutube]);
  useEffect(
    () =>
      alCambiarAjustes((s) => {
        if (s !== slug || enAire(tienda.obtener())) return;
        void refrescarAjustes();
      }),
    [slug, refrescarAjustes],
  );

  /** Fija la parroquia en lo nativo. Si falla, la vista queda en 'error' con «Preparar otra vez». */
  const prepararParroquia = useCallback(async (): Promise<boolean> => {
    try {
      await fijarParroquia(p.origen, slug);
      setParroquiaLista(true);
      return true;
    } catch {
      setParroquiaLista(false);
      setVista('error');
      setAviso(AVISO_PARROQUIA);
      return false;
    }
  }, [p.origen, slug]);

  useEffect(() => {
    setParroquiaLista(false);
    void prepararParroquia();
  }, [prepararParroquia]);

  // Corte de tipo «preparar» (review N3 de la Tarea 6, M6 de la Tarea 8): se vuelve a preparar
  // la cámara sola y, si sale bien, el «Cierra la app…» se cambia por un aviso de que ya está lista.
  // Si la parroquia no quedó fijada, primero se vuelve a fijar; al quedar lista, el efecto de
  // preparar corre solo.
  const volverAPreparar = useCallback(() => {
    preparadaCon.current = null;
    if (!parroquiaLista) {
      void prepararParroquia().then((bien) => {
        if (bien) setAviso(null);
      });
      return;
    }
    void preparar(true).then((bien) => {
      if (!bien) return;
      setErrorSuperado(tienda.obtener().error);
      setAviso(AVISO_CAMARA_LISTA);
    });
  }, [preparar, parroquiaLista, prepararParroquia]);

  pantalla.alArrancar = () => {
    // Un arranque cierra Ajustes aunque se haya abierto mientras se leían los Ajustes (review M4).
    setEnAjustes(false);
    // Y el control de OBS: al terminar la transmisión no tiene que reaparecer encima.
    setEnControl(false);
    setMbps(null);
    setErrorSuperado(null);
    setAvisoServicio(null);
    // Vacía los «ya salió» y pasa a los rótulos; si es la misma Misa después de un corte, sigue donde iba.
    panelRef.current?.inyectar(sigueLaMisma.current ? SCRIPT_IR_A_EN_VIVO : SCRIPT_INICIAR_TRANSMISION);
    sigueLaMisma.current = false;
  };
  pantalla.abrirAjustes = () => {
    setClaveLista(false);
    setEnAjustes(true);
  };
  pantalla.avisar = setAviso;
  pantalla.volverAPreparar = volverAPreparar;
  pantalla.pedirVivo = vivoFacebook.pedirVivo;
  pantalla.terminarVivo = vivoFacebook.terminarVivo;
  pantalla.estadoVivo = vivoFacebook.estadoVivo;
  pantalla.alFacebook = setVivoFb;
  pantalla.facebookCerro = () => setCerroFb(true);

  useEffect(() => {
    if (listo && parroquiaLista) void preparar(true);
  }, [listo, parroquiaLista, preparar]);

  // Eventos de la conexión: el estado lo maneja el orquestador; acá solo Mbps y el mensaje.
  useEffect(() => {
    const s = addEstadoListener((e) => {
      setMbps(e.conexion === 'conectado' ? e.mbps : null);
      if (e.termico !== undefined && e.termico !== null) setTermico(e.termico);
      orq.alEvento(e);
    });
    return () => s.remove();
  }, []);

  // Avisos de YouTube: el orquestador pone el campo youtube de la tienda y el reporte los anota.
  useEffect(() => {
    const s = addYoutubeListener((e) => {
      orq.alYoutube(e);
      seguidor.alYoutube(e);
    });
    return () => s.remove();
  }, []);

  // Red (expo-network). Si no se sabe, se supone que hay: el aviso es solo para «sin internet» seguro.
  useEffect(() => {
    const poner = (s: Network.NetworkState) => {
      setHayRed(aHayRed(s));
      setTipoRed(s.type ?? null);
    };
    Network.getNetworkStateAsync().then(poner, () => undefined);
    const r = Network.addNetworkStateListener(poner);
    return () => r.remove();
  }, []);

  // Estado térmico, temperatura y nivel de la batería, y fps del video, cada 10 s. La batería se lee
  // del nativo y no del aviso de expo-battery, que en Android solo llega cerca del 15 % (Tarea 9h).
  // Bitrate escalonado por calor: solo al aire. Los refs dejan al ciclo (que se arma una vez) leer lo último.
  // Solo con el stream corriendo (en_vivo o reconectando): en 'iniciando' el nativo ignora fijarBitrate.
  const transmitiendoRef = useRef(false);
  transmitiendoRef.current = estado.fase === 'en_vivo' || estado.fase === 'reconectando';
  const calidadRef = useRef<Calidad | undefined>(undefined);
  calidadRef.current = calidad;
  const escalonRef = useRef<{ escalon: Escalon; desdeMs: number }>({ escalon: 0, desdeMs: 0 });
  // Fuera de en_vivo/reconectando el escalón vuelve a 0 (la próxima vista se prepara con el base).
  const faseAntesRef = useRef(estado.fase);
  useEffect(() => {
    const antes = faseAntesRef.current;
    faseAntesRef.current = estado.fase;
    if (estado.fase === 'en_vivo' || estado.fase === 'reconectando') {
      // Entrar al aire desde fuera del stream: el nativo vuelve al bitrate base al soltar (Motor.soltar), pero
      // por si un bitrate bajado de la transmisión anterior sobrevive (RootEncoder lo conserva al preparar
      // de nuevo), se pide el base una vez. Si falla, no pasa nada: el ciclo térmico lo corrige.
      const cal = calidadRef.current;
      if (estado.fase === 'en_vivo' && antes !== 'en_vivo' && antes !== 'reconectando' && cal) {
        fijarBitrate(KBPS[cal][0]).catch(() => undefined);
      }
      return;
    }
    escalonRef.current = { escalon: 0, desdeMs: 0 };
    ultimo.kbpsPedido = null;
  }, [estado.fase]);
  useEffect(() => {
    const leer = () =>
      medirAvisos().then(
        (m) => {
          setTermico(m.termico);
          setTemperatura(m.temperatura);
          const cal = calidadRef.current;
          if (transmitiendoRef.current && cal) {
            const antes = escalonRef.current;
            const ahora = siguienteEscalon(antes, escalonPedido(m), Date.now());
            escalonRef.current = ahora;
            ultimo.kbpsPedido = KBPS[cal][ahora.escalon];
            if (ahora.escalon !== antes.escalon) fijarBitrate(ultimo.kbpsPedido).catch(() => undefined);
          }
          setFpsVideo(m.fpsVideo ?? null);
          const b = leerBateria(m.bateria);
          setBateria(b.nivel);
          setCargando(b.cargando);
        },
        () => undefined,
      );
    void leer();
    const t = setInterval(leer, MEDIR_AVISOS_MS);
    return () => clearInterval(t);
  }, []);

  // No molestar: se revisa al abrir y cada vez que la app vuelve al frente (p. ej. desde los ajustes).
  useEffect(() => {
    const revisar = () => noMolestarActivo().then(setNoMolestar, () => setNoMolestar(null));
    void revisar();
    const s = AppState.addEventListener('change', (e) => {
      if (e === 'active') void revisar();
    });
    return () => s.remove();
  }, []);

  // Pantalla encendida mientras la fase no sea preparando ni terminado.
  const despierta = estado.fase !== 'preparando' && estado.fase !== 'terminado';
  useEffect(() => {
    if (despierta) activateKeepAwakeAsync(ETIQUETA_DESPIERTA).catch(() => undefined);
    else deactivateKeepAwake(ETIQUETA_DESPIERTA).catch(() => undefined);
  }, [despierta]);

  // Registro de rendimiento: un archivo por transmisión, una línea cada 30 s mientras se está al aire.
  useEffect(() => {
    // El archivo se abre recién en en_vivo: un arranque fallido no deja archivo (review M2).
    const accion = accionRegistro(estado.fase);
    if (accion === 'empezar') registrador.empezar();
    else if (accion === 'parar') registrador.parar();
  }, [estado.fase]);

  useEffect(() => {
    const s = addServicioListener(setAvisoServicio);
    return () => s.remove();
  }, []);

  // Reloj: un tic por segundo (el reducer lo ignora fuera del aire).
  useEffect(() => {
    const t = setInterval(() => {
      tienda.despachar({ tipo: 'tic' });
      seguidor.alReloj();
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Escena de la capa: con la transición del logo, cada vez que cambia (y solo con la cámara lista).
  // Un cambio que sale bien borra el aviso de un cambio fallido anterior (review M5).
  const vistaLista = vista === 'lista';
  useEffect(() => {
    if (!vistaLista && !alAire) return;
    cambiarEscena(escenaCapa)
      .then(() => setAvisoEscena(null))
      .catch(() => setAvisoEscena(AVISO_ESCENA));
  }, [escenaCapa, vistaLista, alAire]);

  // Escena y momento del panel: fuera de Cámara bloquea los rótulos (Tarea 2b).
  useEffect(() => {
    panelRef.current?.inyectar(scriptEscena);
  }, [scriptEscena]);

  // Al aire, todo fijo: la guardia de la app y la copia nativa (plan 3a, Decisión 2).
  // Al dejar el aire: se cierra el diálogo de terminar, el panel vuelve a Preparar (review M9) y
  // corre el momento 'al-terminar'. La guardia se suelta primero, así lo agendado en vivo corre antes.
  const estabaAlAire = useRef(false);
  const onMomentoRef = useRef(p.onMomento);
  onMomentoRef.current = p.onMomento;
  useEffect(() => {
    guardiaEnVivo.fijar(alAire);
    fijarEnVivo(alAire).catch(() => undefined);
    if (!alAire) {
      setConfirmar(false);
      if (estabaAlAire.current) {
        panelRef.current?.inyectar(SCRIPT_IR_A_PREPARAR);
        onMomentoRef.current('al-terminar');
        setEleccion('pendiente');
      }
    }
    estabaAlAire.current = alAire;
  }, [alAire]);

  // 'antes-de-iniciar': cada vez que se muestra Antes de iniciar.
  useEffect(() => {
    if (visible !== 'antes') return;
    void releerSemana();
    void Promise.resolve(onMomentoRef.current('antes-de-iniciar')).then(releerSemana, () => undefined);
  }, [visible, releerSemana]);

  // En Preparar se muestra lo último que bajó; al abrir la lista se baja otra vez.
  useEffect(() => {
    if (visible === 'preparar') void releerSemana();
  }, [visible, releerSemana]);
  const abrirSemana = useCallback(() => {
    setSemanaAbierta(true);
    void releerSemana();
    void Promise.resolve(onMomentoRef.current('antes-de-iniciar')).then(releerSemana, () => undefined);
  }, [releerSemana]);

  // Páginas nuevas en la copia (fuera del vivo): se vuelve a montar el panel y se recargan las escenas.
  useEffect(
    () =>
      alCambiarPaginas((s) => {
        if (s !== slug || enAire(tienda.obtener())) return;
        setRecargas((n) => n + 1);
        recargarEscenas().catch(() => undefined);
      }),
    [slug],
  );

  // La línea de la copia en Ajustes: se lee al abrir Ajustes.
  useEffect(() => {
    if (!enAjustes) return;
    let vigente = true;
    estadoCopia(slug).then(
      (e) => {
        if (!vigente) return;
        setTextoDeCopia(textoCopia(e, new Date()));
        setConPatrono(e?.conPatrono !== false);
      },
      () => {
        if (vigente) setTextoDeCopia(textoCopia(null, new Date()));
      },
    );
    return () => {
      vigente = false;
    };
  }, [enAjustes, slug]);

  const onPanelCargadoRef = useRef(p.onPanelCargado);
  onPanelCargadoRef.current = p.onPanelCargado;
  const alCargarPanel = useCallback(() => {
    onPanelCargadoRef.current();
    panelRef.current?.inyectar(scriptEscenaRef.current);
    if (enAire(tienda.obtener())) panelRef.current?.inyectar(SCRIPT_IR_A_EN_VIVO);
  }, []);

  // «Ver cómo se ve», de Ajustes: en Preparar, la vista previa cambia de escena con la transición elegida.
  // La espera deja que Ajustes se cierre y que la página de la transición cargue.
  const esperaTransicion = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(esperaTransicion.current), []);
  const verTransicion = useCallback(() => {
    setEnAjustes(false);
    // Desde Antes de iniciar la capa está en Cámara: se sigue ahí, para que el cambio que se ve sea uno solo.
    if (listoRef.current) setEscenaPrevia('camara');
    setListoParaIniciar(false);
    void prepararRef.current(false);
    clearTimeout(esperaTransicion.current);
    esperaTransicion.current = setTimeout(() => setEscenaPrevia((x) => (x === 'camara' ? 'inicio' : 'camara')), ESPERA_TRANSICION_MS);
  }, []);

  // «Ir a Cámara», del panel: al aire, la escena que sale; en el ensayo, la de la vista previa.
  const irACamara = useCallback(() => {
    if (modoPanelRef.current === 'ensayo') {
      setEscenaPrevia('camara');
      return;
    }
    const { fase: f } = tienda.obtener();
    if (f === 'en_vivo' || f === 'reconectando') tienda.despachar({ tipo: 'escena', escena: 'camara' });
  }, []);

  // Al reconectar, el aviso «Señal débil» (avisosActivos) ocupa el lugar del mensaje de la conexión.
  const mensajeVivo = avisoServicio ?? avisoEscena ?? aviso;
  const avisos = avisosActivos({
    conexion: conexionParaAvisos(estado.fase),
    bateria,
    temperatura,
    termico,
    hayRed,
    calidad,
  });

  // Con la pantalla atenuada, una reconexión, un aviso nuevo o un mensaje nuevo no pasarían inadvertidos:
  // se despierta sola. Va antes del return temprano para no cambiar el orden de los hooks.
  const idsAvisosRef = useRef<string[]>([]);
  useEffect(() => {
    const ids = avisos.map((a) => a.id);
    const previos = idsAvisosRef.current;
    idsAvisosRef.current = ids;
    if (ids.some((id) => !previos.includes(id))) atenuador.despertar();
  }, [avisos, atenuador]);
  useEffect(() => {
    if (estado.fase === 'reconectando') atenuador.despertar();
  }, [estado.fase, atenuador]);
  useEffect(() => {
    if (mensajeVivo) atenuador.despertar();
  }, [mensajeVivo, atenuador]);

  if (!listo) return <View style={[estilos.raiz, { backgroundColor: colores.fondo }]} />;

  const resumenFb = destinosFb ? resumenTira(destinosFb, eleccionesFb) : null;
  const errorVisible = estado.error !== null && estado.error !== errorSuperado ? estado.error : null;
  const mensajeAntes = errorVisible ?? aviso ?? avisoEscena;
  // Plegar y desplegar Preparar. El panel avisa al deslizarse; un toque en la franja despliega.
  const alDeslizarPanel = useCallback((abajo: boolean) => setPlegadoPedido(abajo), []);
  const desplegar = useCallback(() => {
    setPlegadoPedido(false);
    panelRef.current?.inyectar(SCRIPT_DESPLEGADO);
  }, []);
  // Un aviso, la cámara sin preparar o salir de Preparar despliegan solos: nada importante queda escondido.
  const debeDesplegar = plegadoPedido && (pantallaActual !== 'preparar' || vista !== 'lista' || !!mensajeAntes);
  useEffect(() => {
    if (debeDesplegar) desplegar();
  }, [debeDesplegar, desplegar]);
  const hoy = fechaLocal(new Date());
  const textoDatos = enPanel ? textoFaltan(enPanel.faltan) : null;
  const deLaSemana = enPanel !== null && sigueElegida(enPanel, elegida);
  const transmision = {
    nombre: lineaTransmision(enPanel, elegida) ?? 'Elegir transmisión',
    detalle: [deLaSemana ? 'Transmisión elegida' : 'Sin elegir de la semana', textoDatos].filter((x) => x !== null).join(' · '),
  };

  const enPreparar = deLaSemana
    ? transmision
    : { nombre: resumenSemana(semana.items, semana.tipos, semana.bajadaEn, new Date()), detalle: TEXTOS_SEMANA.botonSemana };
  // Es un Modal: no tiene que tapar la portada, Ajustes ni el aviso de Facebook.
  // El resumen al terminar: una vez que se cierra, se olvida.
  const [, repintar] = useState(0);
  const ultimoReporte = seguidor.ultimo();
  const reporteFinal = ultimoReporte?.estado === 'terminado' ? ultimoReporte.reporte : null;
  const conResumen = resumenALaVista({
    fase: estado.fase,
    reporte: reporteFinal,
    parroquiaId: p.parroquia.id,
    conPortada: p.conPortada,
    enAjustes,
    cerroFb,
  });
  const listaALaVista = (visible === 'antes' && eleccion === 'pendiente') || (visible === 'preparar' && semanaAbierta);

  return (
    <View
      style={[estilos.raiz, { backgroundColor: colores.fondo }]}
      onTouchStart={() => {
        atenuador.tocar();
      }}
    >
      {/* El orden de estos hijos no cambia nunca: la vista previa y el panel siguen montados al girar. */}
      <View
        style={[estilos.lienzo, lugares.lienzo]}
        // Con el control de OBS encima, TalkBack no entra a lo que queda debajo.
        accessibilityElementsHidden={enControl && !alAire}
        importantForAccessibility={enControl && !alAire ? 'no-hide-descendants' : 'auto'}
      >
        {/* Con el control de OBS abierto la vista previa no se monta: al irse su superficie, lo nativo suelta la
            cámara (Motor.superficieFuera) y el lector del QR la puede usar. Vuelve sola al cerrarlo. */}
        {enControl && !alAire ? null : <VistaTransmisor style={[estilos.vista, lugares.vista]} />}
        {/* collapsable={false}: la vista nativa existe siempre, así ocultarla a TalkBack no mueve el panel de lugar. */}
        <View
          collapsable={false}
          style={[estilos.zona, zonaPanel]}
          accessibilityElementsHidden={panelOculto}
          importantForAccessibility={panelOculto ? 'no-hide-descendants' : 'auto'}
        >
          <ColumnaPanel
            key={`${slug}-${recargas}`}
            panelRef={panelRef}
            origen={p.origen}
            slug={slug}
            lista={parroquiaLista}
            tema={tema}
            onIrACamara={irACamara}
            onEstado={alEstadoPanel}
            onAgregar={agregarALaSemana}
            onDeslizado={alDeslizarPanel}
            onCargado={alCargarPanel}
            estilo={estiloPanel}
          />
        </View>
        <View style={[estilos.zona, lugares.barra]}>
          {enCompleta ? null : (
            <BarraSuperior
              fase={estado.fase}
              segundos={estado.segundos}
              cuentaFinal={estado.cuentaFinal}
              mbps={mbps}
              bateria={bateria}
              temperatura={temperatura}
              fps={fpsVideo}
              hayRed={hayRed}
              tipoRed={tipoRed}
              parroquia={p.parroquia.nombre}
              linea={lineaTransmision(enPanel, elegida, lugares.vertical ? hoy : undefined)}
              vertical={lugares.vertical}
              zonas={zonas}
              ajustesDisponible={!alAire}
              onAjustes={() => setEnAjustes(true)}
              onTerminar={() => setConfirmar(true)}
              onCancelar={orq.cancelar}
            />
          )}
        </View>
        {visible === null ? null : visible === 'preparar' ? (
          <PrepararVertical
            vista={vista}
            mensaje={mensajeAntes}
            escena={escenaPrevia}
            onEscena={setEscenaPrevia}
            onListo={() => setListoParaIniciar(true)}
            onPrepararOtraVez={volverAPreparar}
            zonaVista={lugares.vista}
            zonaEtiqueta={lugares.etiqueta}
            transmision={enPreparar}
            onVerSemana={abrirSemana}
            zonaTira={lugares.tira}
            zonaSemana={lugares.semana}
            zonaListo={lugares.listo}
            zonaControl={lugares.control}
            zonaFranja={lugares.franja}
            plegado={plegado}
            onDesplegar={desplegar}
            onControlObs={() => setEnControl(true)}
          />
        ) : (
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {visible === 'aire' && !empezando ? (
              <EnVivo
                fase={estado.fase}
                escena={estado.escena}
                mensaje={mensajeVivo}
                avisos={avisos}
                facebook={chipsFacebook(vivoFb)}
                youtube={estado.youtube}
                onEscena={(escena) => tienda.despachar({ tipo: 'escena', escena })}
                zonaVista={lugares.vista}
                zonaTira={lugares.tira}
                completa={enCompleta}
              />
            ) : (
              <AntesDeIniciar
                vista={vista}
                claveLista={claveLista}
                faltaServidor={faltaServidor}
                claveNueva={claveNueva}
                mensaje={empezando ? mensajeVivo : mensajeAntes}
                terminada={estado.fase === 'terminado'}
                avisos={avisos}
                hayRed={hayRed}
                tipoRed={tipoRed}
                bateria={bateria}
                cargando={cargando}
                noMolestar={noMolestar}
                youtube={ajusteYoutube?.hay ? { encendido: ajusteYoutube.encendido, onCambiar: cambiarYoutube } : undefined}
                onActivarNoMolestar={() => void abrirNoMolestar().catch(() => undefined)}
                onIniciar={() => void orq.iniciar()}
                tira={
                  resumenFb && destinosFb
                    ? {
                        principal: resumenFb.principal,
                        extras: resumenFb.extras,
                        paginas: 1 + extrasElegidos(destinosFb, eleccionesFb).length,
                        titulo: textosActuales.titulo,
                        onCambiar: () => setPaginasAbiertas(true),
                      }
                    : null
                }
                onAjustes={() => setEnAjustes(true)}
                onPrepararOtraVez={volverAPreparar}
                onVolverAPreparar={() => setListoParaIniciar(false)}
                onVerSemana={() => {
                  setEleccion('pendiente');
                  void releerSemana();
                }}
                transmision={transmision}
                datos={textoDatos === null ? null : textoDatos[0].toUpperCase() + textoDatos.slice(1)}
                faltanDatos={(enPanel?.faltan ?? 0) > 0}
                datosALaVista={conDatos}
                onDatos={setDatosALaVista}
                empezando={empezando}
                onCancelar={orq.cancelar}
                zonaVista={lugares.vista}
                zonaAbajo={lugares.tira}
                zonaPanel={lugares.panel}
              />
            )}
          </View>
        )}
        {listaALaVista && !p.conPortada && !enAjustes && !cerroFb && !conResumen ? (
          <ElegirTransmision
            items={semana.items}
            hoy={semana.hoy}
            tipos={semana.tipos}
            hayRed={hayRed}
            bajadaEn={semana.bajadaEn}
            onUsar={(item) => usarTransmision(item, false)}
            onEditar={(item) => usarTransmision(item, true)}
            onSinPreparar={() => {
              seguimiento.soltar();
              setElegida(null);
              setEleccion('hecha');
              setSemanaAbierta(false);
            }}
            onCerrar={() => {
              if (visible === 'antes') setEleccion('hecha');
              setSemanaAbierta(false);
            }}
          />
        ) : null}
        {visible === 'aire' ? (
          <View style={[estilos.zona, lugares.vista]} pointerEvents="box-none">
            <ControlesCamara
              rango={rangoDeZoom}
              zoom={zoom}
              onZoom={cambiarZoom}
              completa={enCompleta}
              onCompleta={setCompleta}
              fase={estado.fase}
              // El reloj solo se ve en pantalla completa; fuera de ella el valor fijo evita redibujar cada segundo.
              segundos={enCompleta ? estado.segundos : 0}
              fps={fpsVideo}
              bateria={bateria}
              silenciado={silenciado}
              onSilenciar={cambiarSilencio}
            />
          </View>
        ) : null}
      </View>

      {enControl && !alAire ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colores.fondo },
            { paddingTop: zonas.top, paddingBottom: zonas.bottom, paddingLeft: zonas.left, paddingRight: zonas.right },
          ]}
        >
          <View style={estilos.dentroDeControl}>
            <PantallaControlObs
              slug={slug}
              onVolver={() => {
                setEnControl(false);
                // Al volver a montarse la vista previa, lo nativo la arranca solo (Motor.superficieLista).
                void preparar(false);
              }}
            />
          </View>
        </View>
      ) : null}

      {enAjustes && !alAire ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colores.fondo },
            { paddingTop: zonas.top, paddingBottom: zonas.bottom, paddingLeft: zonas.left, paddingRight: zonas.right },
          ]}
        >
          <Ajustes
            slug={slug}
            onVolver={() => {
              setEnAjustes(false);
              void preparar(false);
            }}
            conPatrono={conPatrono}
            onTransicion={(x) => void fijarTransicion(x).catch(() => undefined)}
            onVerTransicion={vista === 'lista' ? verTransicion : undefined}
            cuenta={{
              cuenta: p.cuenta,
              parroquia: p.parroquia,
              puedeCambiar: p.cantidadParroquias > 1,
              textoCopia: textoDeCopia,
              enVivo: alAire,
              onCambiarParroquia: () => {
                setEnAjustes(false);
                p.onCambiarParroquia();
              },
              onCerrarSesion: () => {
                void p.onCerrarSesion();
              },
            }}
          />
        </View>
      ) : null}

      {destinosFb?.principal ? (
        <ElegirPaginas
          visible={paginasAbiertas && !alAire}
          principal={destinosFb.principal}
          extras={destinosFb.extras}
          elegidas={extrasElegidos(destinosFb, eleccionesFb)}
          onCambiar={(ids) => {
            setEleccionesFb(ids);
            guardarElecciones(slug, ids).catch(() => undefined);
          }}
          onListo={() => setPaginasAbiertas(false)}
          textos={textosActuales}
          onCambiarTextos={setTextosEditados}
          onCerrar={() => setPaginasAbiertas(false)}
        />
      ) : null}
      <FacebookCerro
        visible={cerroFb}
        puedeIniciar={vista === 'lista' && claveLista === true}
        onTerminar={() => setCerroFb(false)}
        // Único camino a un vivo nuevo: este toque (orq.iniciar crea el vivo de nuevo).
        onIniciarNueva={() => {
          if (vista !== 'lista' || claveLista !== true) return;
          setCerroFb(false);
          sigueLaMisma.current = true;
          void orq.iniciar().finally(() => {
            sigueLaMisma.current = false;
          });
        }}
      />
      {conResumen && reporteFinal ? (
        <ResumenFinal
          key={reporteFinal.id}
          reporte={reporteFinal}
          hayRed={hayRed}
          almacen={almacenReportes}
          subir={subidaReportes.subir}
          onListo={() => {
            seguidor.soltar();
            repintar((n) => n + 1);
          }}
        />
      ) : null}
      <ConfirmarTerminar
        visible={confirmar && alAire}
        segundos={estado.segundos}
        cuentaFinal={estado.fase === 'terminando' ? estado.cuentaFinal : null}
        onGracias={() => {
          setConfirmar(false);
          orq.terminarConGracias();
        }}
        onSeguir={() => {
          setConfirmar(false);
          orq.seguir();
        }}
        onAhora={() => {
          setConfirmar(false);
          orq.terminarAhora();
        }}
        onCerrar={() => setConfirmar(false)}
      />
      {atenuada && (
        <View
          style={estilos.cortina}
          onStartShouldSetResponder={() => true}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        />
      )}
      <StatusBar hidden />
    </View>
  );
}

const estilos = StyleSheet.create({
  // Absorbe el toque que despierta la pantalla atenuada; sin fondo, el brillo bajo ya la oscurece.
  cortina: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, elevation: 1000 },
  raiz: { flex: 1 },
  dentroDeControl: { flex: 1 },
  lienzo: { position: 'absolute' },
  zona: { position: 'absolute' },
  vista: { position: 'absolute', backgroundColor: '#000' },
});
