// La raíz de la app (plan 3a, Tarea 16): decide qué se muestra según la fase de la sesión.
// - `cargando`: el fondo; `entrar`, `elegir`, `sin-parroquias`, `sin-acceso` y `error-almacen`: las
//   pantallas de acceso; `lista`: la app de transmisión, con la parroquia elegida.
// - Corre los momentos del sincronizador: 'abrir' una vez por cada entrada a `lista` con una
//   parroquia (con red, o cuando vuelve la red; ver sincronizar/abrir.ts), y los que pide App
//   ('antes-de-iniciar' y 'al-terminar').
// Nada de acá escribe en console.* ni toca la contraseña o los tokens.
import { useFonts } from 'expo-font';
import * as Network from 'expo-network';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import App from '../App';
import { almacenAjustes } from './ajustes/almacen';
import { avisarCambioDeAjustes, registrarAjustes } from './ajustes/descarga';
import { borrarCopia, borrarCopias, descargarCopia, fijarOrientacion, limpiarTodo } from '../modules/transmisor';
import { FUENTES } from './componentes/tema';
import { TemaProvider, useApariencia } from './componentes/temaApp';
import { useZonas } from './componentes/useZonas';
import { obtenerConfig } from './config/compilacion';
import { registrarLimpiezaCapa } from './capa/limpieza';
import { avisarCambioDePaginas, registrarCopias } from './copias/copias';
import { borrarElecciones, borrarEleccionesDe, registrarElecciones } from './facebook/elecciones';
import { almacenObs, registrarControlObs } from './obs/almacenObs';
import { almacenReportes } from './reportes/almacen';
import { subidaReportes } from './reportes/enApp';
import { registrarReportes } from './reportes/subir';
import { almacenSemana } from './semana/almacen';
import { registrarSemana } from './semana/sincronizar';
import { aHayRed } from './estado/red';
import Aviso, { avisarReporteSinSubir, confirmarCerrarSesion } from './pantallas/acceso/Aviso';
import ElegirParroquia from './pantallas/acceso/ElegirParroquia';
import Entrar from './pantallas/acceso/Entrar';
import SubiendoReporte, { mostrarSubiendo } from './pantallas/acceso/SubiendoReporte';
import Portada from './pantallas/Portada';
import { ESPERA_MAXIMA_MS, fasePortada } from './portada/portada';
import { crearClientePlataforma, type ClientePlataforma } from './plataforma/cliente';
import { cerrarConReportes } from './sesion/cerrarConReportes';
import { controlSesion } from './sesion/control';
import { guardiaEnVivo } from './sesion/guardia';
import { crearControlAbrir } from './sincronizar/abrir';
import { limpiezas, sincronizador, type ContextoSincronizar, type Momento } from './sincronizar/sincronizar';

// El splash del sistema queda hasta que carguen las fuentes y la sesión.
// Se llama acá, fuera del componente, como pide expo-splash-screen.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const config = obtenerConfig();

// La tarea 'ajustes-app' va antes de 'paginas': las tareas corren en serie y las imágenes pueden tardar
// minutos con mala señal; mientras tanto el celular quedaba sin la clave o con la vieja.
registrarAjustes(sincronizador, limpiezas, { almacen: almacenAjustes, avisar: avisarCambioDeAjustes });
// Una sola vez por proceso: la tarea 'paginas' (después de 'acceso', que registra el control) y la
// limpieza de las copias.
const plataforma: ClientePlataforma | null = config.ok ? crearClientePlataforma({ origen: config.config.origenPlataforma }) : null;
if (config.ok) {
  registrarCopias(sincronizador, limpiezas, {
    origen: config.config.origenPlataforma,
    fetch: (...a: Parameters<typeof fetch>) => fetch(...a),
    nativo: { descargarCopia, borrarCopia, borrarCopias },
    alCambiarPaginas: avisarCambioDePaginas,
  });
}
// La llave vieja de ajustes se borra.
almacenAjustes.borrarViejos().catch(() => undefined);

/** Lo que se sabe de la red: si no se sabe, se supone que hay (como el aviso de App). */
let hayRed = true;
const controlAbrir = crearControlAbrir();

/** El contexto para sincronizar ahora, o null sin red o sin parroquia. */
function contextoAhora(): Omit<ContextoSincronizar, 'momento'> | null {
  if (!hayRed) return null;
  const parroquia = controlSesion.tienda.obtener().parroquia;
  if (!parroquia) return null;
  return {
    parroquia,
    sesion: controlSesion.sesion,
    cliente: controlSesion.cliente,
    enVivo: guardiaEnVivo.enVivo,
    sigueElegida: () => controlSesion.tienda.obtener().parroquia?.id === parroquia.id,
  };
}

// La tarea 'reportes' va antes de 'semana': son pocos bytes y la bajada puede tardar.
const reportes = registrarReportes(sincronizador, limpiezas, subidaReportes, almacenReportes);

// La tarea 'semana' va después de las de 3a y 3c (plan 3b). Además corre sola 2 s después de un cambio y al volver
// la red, con el mismo contexto.
const sincronizarSemana = config.ok
  ? registrarSemana(sincronizador, limpiezas, {
      origen: config.config.origenPlataforma,
      fetch: (...a: Parameters<typeof fetch>) => fetch(...a),
      almacen: almacenSemana,
      contexto: contextoAhora,
    })
  : () => undefined;
// La limpieza 'capa' va al final: libera la capa nativa al cerrar sesión (no depende de config).
registrarLimpiezaCapa(limpiezas, { limpiarTodo });
// Las casillas de Facebook de cada parroquia se borran con la limpieza de cuentas (Tarea 10).
registrarElecciones(limpiezas, { borrarElecciones, borrarEleccionesDe });
// La conexión guardada con el OBS de la PC lleva su contraseña: se borra con la limpieza de cuentas.
registrarControlObs(limpiezas, almacenObs);

/** Cerrar sesión: primero se suben los reportes que faltan, o se avisa que se pierden. */
const cerrarSesion = (): Promise<{ error?: 'en-vivo' }> =>
  cerrarConReportes({
    cola: almacenReportes.contar,
    subir: () => subidaReportes.subir(),
    mostrar: mostrarSubiendo,
    plazoMs: 10_000,
    avisar: avisarReporteSinSubir,
    cerrar: () => controlSesion.cerrarSesion(),
    enVivo: guardiaEnVivo.enVivo,
  });

function correrMomento(m: Momento): Promise<unknown> | void {
  const base = contextoAhora();
  if (!base) return;
  const correr = () => sincronizador.sincronizar(m, base);
  // 'abrir' va en fila: si la de otra parroquia sigue en vuelo, esta espera y corre la suya.
  return m === 'abrir' ? controlAbrir.correr(base.parroquia.id, correr) : correr();
}

export default function Raiz() {
  return (
    <TemaProvider>
      <Contenido />
      <SubiendoReporte />
    </TemaProvider>
  );
}

function Contenido() {
  const { colores, tema } = useApariencia();
  const [fuentesListas, errorFuentes] = useFonts(FUENTES);
  const fuentes = fuentesListas || errorFuentes !== null;
  const estado = useSyncExternalStore(controlSesion.tienda.suscribir, controlSesion.tienda.obtener);
  const enLista = estado.fase === 'lista' && estado.parroquia !== null;
  // Las pantallas de acceso también dejan el espacio de las barras del sistema (Tarea 9i): la app
  // dibuja de borde a borde y antes la barra de botones tapaba lo de abajo.
  const zonas = useZonas();

  useEffect(() => {
    void controlSesion.cargar();
  }, []);

  // Apertura, una sola vez: splash del sistema hasta tener las fuentes y la sesión; después la portada, encima
  // de lo que toque (Entrar, Elegir, un aviso o la app). En la app espera además al panel (src/portada/portada.ts).
  const arranco = useRef(false);
  if (fuentes && estado.fase !== 'cargando') arranco.current = true;
  const base = arranco.current;
  const [panelCargado, setPanelCargado] = useState(false);
  const [animacionLista, setAnimacionLista] = useState(false);
  const [esperaVencida, setEsperaVencida] = useState(false);
  const alCargarPanel = useCallback(() => setPanelCargado(true), []);
  const alTerminarPortada = useCallback(() => setAnimacionLista(true), []);
  // Elegir otra parroquia después no la vuelve a mostrar.
  const cerrada = useRef(false);
  const fasePortadaAhora = fasePortada({
    fuentesListas: base,
    panelCargado: panelCargado || !enLista || !config.ok,
    animacionTerminada: animacionLista,
    vencida: esperaVencida,
  });
  if (fasePortadaAhora === 'app') cerrada.current = true;
  const portada = cerrada.current ? 'app' : fasePortadaAhora;
  useEffect(() => {
    if (!base) return;
    const t = setTimeout(() => setEsperaVencida(true), ESPERA_MAXIMA_MS);
    return () => clearTimeout(t);
  }, [base]);
  useEffect(() => {
    if (portada !== 'nativo') SplashScreen.hideAsync().catch(() => undefined);
  }, [portada]);

  // Entrar y Elegir son de celular parado (fila E); Sin acceso, acostado (VicAppSinAcceso). Al volver de
  // App puede haber quedado acostado.
  // `cargando` no gira nada (abre parado, como app.json).
  const orientacionAcceso =
    estado.fase === 'entrar' || estado.fase === 'elegir'
      ? 'vertical'
      : estado.fase === 'sin-acceso' || estado.fase === 'sin-parroquias' || estado.fase === 'error-almacen'
        ? 'horizontal'
        : null;
  useEffect(() => {
    if (!enLista && orientacionAcceso) fijarOrientacion(orientacionAcceso).catch(() => undefined);
  }, [enLista, orientacionAcceso]);

  // 'abrir': una vez por cada entrada a `lista` con una parroquia, con red. Al salir de `lista`
  // (cerrar sesión, sesión vencida, Elegir otra) se olvida: lo bajado pudo haberse borrado.
  const parroquiaId = enLista ? estado.parroquia?.id ?? null : null;
  const parroquiaIdRef = useRef(parroquiaId);
  parroquiaIdRef.current = parroquiaId;
  useEffect(() => {
    if (parroquiaId === null) controlAbrir.olvidar();
    else if (controlAbrir.debeCorrer(parroquiaId)) correrMomento('abrir');
  }, [parroquiaId]);

  // La red: si vuelve y 'abrir' todavía no corrió para esta entrada, corre ahora; si ya corrió, sube lo que quedó de la semana y
  // los reportes.
  useEffect(() => {
    let vigente = true;
    const alCambiar = (s: Network.NetworkState) => {
      const habia = hayRed;
      hayRed = aHayRed(s);
      if (!vigente || !hayRed) return;
      if (controlAbrir.debeCorrer(parroquiaIdRef.current)) correrMomento('abrir');
      else if (!habia && parroquiaIdRef.current !== null) {
        reportes.ya();
        sincronizarSemana();
      }
    };
    Network.getNetworkStateAsync().then(alCambiar, () => undefined);
    const r = Network.addNetworkStateListener(alCambiar);
    return () => {
      vigente = false;
      r.remove();
    };
  }, []);

  const onMomento = useCallback((m: Momento) => correrMomento(m), []);
  const onCambiarParroquia = useCallback(() => controlSesion.cambiarParroquia(), []);
  const onCerrarSesion = cerrarSesion;
  const cerrarConConfirmacion = useCallback(() => confirmarCerrarSesion(() => void cerrarSesion()), []);

  if (!fuentes) return <View style={[estilos.raiz, { backgroundColor: colores.fondo }]} />;

  // Mismo lugar y misma clave en las dos ramas: no se vuelve a montar si cambia lo de abajo.
  const laPortada = base ? <Portada key="portada" visible={portada === 'portada'} zonas={zonas} onTerminada={alTerminarPortada} /> : null;

  if (enLista && estado.parroquia && config.ok) {
    return (
      <View style={estilos.raiz}>
        <App
          key="app"
          parroquia={estado.parroquia}
          cuenta={estado.cuenta}
          cantidadParroquias={estado.parroquias.length}
          origen={config.config.origenPlataforma}
          onMomento={onMomento}
          onCambiarParroquia={onCambiarParroquia}
          onCerrarSesion={onCerrarSesion}
          conPortada={portada !== 'app'}
          onPanelCargado={alCargarPanel}
        />
        {laPortada}
      </View>
    );
  }

  let contenido: ReactNode;
  if (!config.ok) {
    contenido = <Aviso tipo="config" nombre={config.falta} />;
  } else {
    switch (estado.fase) {
      case 'entrar':
        contenido = <Entrar control={controlSesion} plataforma={plataforma!} aviso={estado.aviso} />;
        break;
      case 'elegir':
        contenido = <ElegirParroquia control={controlSesion} origen={config.config.origenPlataforma} />;
        break;
      case 'sin-parroquias':
        contenido = <Aviso tipo="sin-parroquias" onCerrarSesion={cerrarConConfirmacion} />;
        break;
      case 'sin-acceso':
        contenido = (
          <Aviso
            tipo="sin-acceso"
            nombre={estado.perdida?.nombre}
            hayOtras={estado.parroquias.length > 0}
            onElegir={onCambiarParroquia}
            onCerrarSesion={cerrarConConfirmacion}
          />
        );
        break;
      case 'error-almacen':
        // Con la configuración bien, lo que falla es el almacén seguro del celular.
        contenido = <Aviso tipo="config" nombre="el almacén seguro del celular" />;
        break;
      default:
        // `cargando` (y `lista` sin parroquia, que el reductor no produce): el fondo.
        contenido = null;
    }
  }

  return (
    <View style={estilos.raiz}>
      <View
        key="acceso"
        style={[
          estilos.raiz,
          { backgroundColor: colores.fondo },
          { paddingTop: zonas.top, paddingBottom: zonas.bottom, paddingLeft: zonas.left, paddingRight: zonas.right },
        ]}
      >
        {contenido}
        <StatusBar style={tema === 'claro' && portada === 'app' ? 'dark' : 'light'} />
      </View>
      {laPortada}
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1 },
});
