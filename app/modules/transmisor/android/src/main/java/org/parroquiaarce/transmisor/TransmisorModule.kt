package org.parroquiaarce.transmisor

import android.content.pm.ActivityInfo
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.WindowInsets
import android.webkit.CookieManager
import android.webkit.WebStorage
import android.webkit.WebView
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Módulo nativo de la transmisión: cámara a Facebook (Etapa 1).
// Capa de escenas encima de la cámara (Tarea 7). Servicio en primer plano, datos para los avisos y
// registro de rendimiento (Tarea 9).
class TransmisorModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Transmisor")

    // Cambios de conexión: { conexion, motivo, kbps, termico }.
    // Cambios de las barras del sistema o del recorte: { top, bottom, left, right } en dp (Tarea 9i).
    // Cambios del estado de YouTube: { estado } («conectado», «reconectando», «rechazo», «perdido»).
    Events("onEstado", "onServicio", "onZonas", "onYoutube")

    OnCreate {
      // Antes de cualquier conexión: RootEncoder escribe la clave con Log.i.
      RegistroSeguro.activar()
      Motor.alEvento = { cuerpo -> sendEvent("onEstado", cuerpo) }
      Motor.alServicio = { ok -> sendEvent("onServicio", mapOf("ok" to ok)) }
      Motor.alYoutube = { cuerpo -> sendEvent("onYoutube", cuerpo) }
    }

    // Todo en el hilo principal, como el resto de Motor y Capa (review de la Tarea 7). El hilo
    // de OnDestroy no está verificado: si ya es el principal se hace en el acto.
    OnDestroy {
      // Los callbacks se sueltan en el acto: el runtime de JS se libera enseguida y un evento
      // posterior no debe llegarle (review M3 de la Tarea 9).
      Motor.alEvento = null
      Motor.alServicio = null
      Motor.alYoutube = null
      Zonas.olvidarAviso()
      val enPrincipal = Looper.myLooper() == Looper.getMainLooper()
      Log.w("Transmisor", "destroy en principal=$enPrincipal")
      val soltar = Runnable {
        Motor.terminar()
        Capa.liberar()
        Registro.cerrar()
        Zonas.soltar()
      }
      if (enPrincipal) soltar.run() else Handler(Looper.getMainLooper()).post(soltar)
    }

    AsyncFunction("version") {
      "0.1.0"
    }

    AsyncFunction("prepararVista") { calidad: String, microfono: String ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      val actividad = appContext.currentActivity ?: throw IllegalStateException("Sin actividad.")
      // En vivo no se cambia nada: Motor.prepararVista lo rechaza, pero la capa se toca antes.
      if (Motor.transmitiendo) throw IllegalStateException("No se puede cambiar la calidad durante la transmisión.")
      // La capa se renderiza al tamaño de la transmisión (no a 1080p fijo) y va antes que la vista previa:
      // al arrancar el GL se le pone el filtro.
      if (calidad == "1080p") Capa.fijarTamano(1920, 1080) else Capa.fijarTamano(1280, 720)
      Capa.crear(actividad)
      Motor.prepararVista(ctx, calidad, microfono)
    }.runOnQueue(Queues.MAIN)

    // urlYoutube: la URL completa de YouTube, o '' para salir solo a Facebook.
    AsyncFunction("iniciar") { url: String, clave: String, urlYoutube: String ->
      // En vivo, todo fijo (etapa 3a): la copia guardada se congela antes de salir al aire. La
      // suelta el JS con fijarEnVivo(false) al terminar.
      Copias.fijarEnVivo(true)
      Motor.iniciar(url, clave, urlYoutube)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("terminar") {
      Motor.terminar()
    }.runOnQueue(Queues.MAIN)

    // Zoom de la cámara (Tarea 9g).
    AsyncFunction("rangoZoom") {
      Motor.rangoZoom()
    }.runOnQueue(Queues.MAIN)

    // Silencia o abre el micrófono (2026-11-27): Facebook recibe silencio, el video sigue.
    AsyncFunction("silenciarMicrofono") { si: Boolean ->
      Motor.silenciarMicrofono(si)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("ponerZoom") { nivel: Double ->
      Motor.ponerZoom(nivel)
    }.runOnQueue(Queues.MAIN)

    // Cambia el bitrate de video en vivo (baja solo con el calor); sin transmisión no hace nada.
    AsyncFunction("fijarBitrate") { kbps: Int ->
      Motor.fijarBitrate(kbps)
    }.runOnQueue(Queues.MAIN)

    // Brillo de la ventana (Tarea 3 del plan de rendimiento): la app lo baja a 0.1 tras 30 s sin
    // tocar al aire y vuelve con -1.0 (BRIGHTNESS_OVERRIDE_NONE, el del sistema). Sin actividad no
    // hace nada.
    AsyncFunction("fijarBrillo") { nivel: Double ->
      val actividad = appContext.currentActivity
      if (actividad != null) {
        val atributos = actividad.window.attributes
        atributos.screenBrightness = nivel.toFloat()
        actividad.window.attributes = atributos
      }
    }.runOnQueue(Queues.MAIN)

    // Transición del logo a otra escena; resuelve al terminar (unos 2 s).
    AsyncFunction("cambiarEscena") { escena: String, promise: Promise ->
      Capa.cambiarEscena(
        escena,
        { promise.resolve(null) },
        { e: CodedException -> promise.reject(e.code, e.message, null) },
      )
    }.runOnQueue(Queues.MAIN)

    // Estilo de la pantalla final «Producción» (Tarea 9d): «claro» o «azul».
    AsyncFunction("fijarEstiloFinal") { estilo: String ->
      Capa.fijarEstiloProduccion(estilo)
    }.runOnQueue(Queues.MAIN)

    // La transición entre escenas: parroquia, logo, patrono, fundido o corte, y cuántos segundos dura (1 a 5).
    AsyncFunction("fijarTransicion") { tipo: String, duracion: Int ->
      Capa.fijarTransicion(tipo, duracion)
    }.runOnQueue(Queues.MAIN)

    // Estado del panel (JSON) para las escenas de la capa.
    AsyncFunction("actualizarEstado") { json: String ->
      Capa.actualizarEstado(json)
    }.runOnQueue(Queues.MAIN)

    // Datos para los avisos y el registro: { termico, temperatura, memoriaMb, fpsVideo, fpsCapa }.
    // Corre fuera del hilo principal (Debug.getPss lee /proc y puede tardar).
    AsyncFunction("medir") {
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      mapOf(
        "termico" to Sistema.termico(ctx),
        "temperatura" to Sistema.temperaturaBateria(ctx),
        "memoriaMb" to Sistema.memoriaMb(),
        "fpsVideo" to Motor.fpsVideo,
        "fpsCapa" to Capa.fps(),
      ) + Motor.estadisticasEnvio()
    }

    // Solo lo que usan los avisos (cada 10 s): sin Debug.getPss, que es lento (review M5).
    // También los fps del video, para la barra superior (prueba del 2026-11-07), y la batería cruda
    // (Tarea 9h: el aviso de nivel de expo-battery solo llega cerca del 15 %).
    AsyncFunction("medirAvisos") {
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      mapOf(
        "termico" to Sistema.termico(ctx),
        "temperatura" to Sistema.temperaturaBateria(ctx),
        "fpsVideo" to Motor.fpsVideo,
        "bateria" to Sistema.bateria(ctx),
      )
    }

    AsyncFunction("abrirRegistro") { nombre: String, encabezado: String ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Registro.abrir(ctx, nombre, encabezado)
    }

    AsyncFunction("anotarRegistro") { linea: String ->
      Registro.anotar(linea)
    }

    AsyncFunction("cerrarRegistro") {
      Registro.cerrar()
    }

    /** Ruta del registro más nuevo, o null. */
    AsyncFunction("ultimoRegistro") {
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Registro.ultimo(ctx)
    }

    /** true si No molestar está activo; null si no se sabe. */
    AsyncFunction("noMolestarActivo") {
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Sistema.noMolestarActivo(ctx)
    }

    AsyncFunction("abrirNoMolestar") {
      val actividad = appContext.currentActivity ?: throw IllegalStateException("Sin actividad.")
      Sistema.abrirNoMolestar(actividad)
    }.runOnQueue(Queues.MAIN)

    // Orientación de la pantalla del operador (Tarea 9c): «vertical» para Preparar, «horizontal»
    // para Antes de iniciar y durante toda la transmisión. Fija, sin girar con el sensor.
    // La actividad no se recrea al girar: el manifiesto trae orientation|screenSize en configChanges
    // (lo pone la plantilla de Expo), así la vista de la cámara y el WebView del panel siguen.
    // Sin dependencia nueva: Activity.setRequestedOrientation existe desde la API 1.
    AsyncFunction("fijarOrientacion") { orientacion: String ->
      val actividad = appContext.currentActivity ?: throw IllegalStateException("Sin actividad.")
      val pedida = when (orientacion) {
        "vertical" -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        "horizontal" -> ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
        // El control de OBS: sigue el giro del celular, respetando el bloqueo de giro del sistema.
        "libre" -> ActivityInfo.SCREEN_ORIENTATION_USER
        else -> throw IllegalArgumentException("Orientación desconocida.")
      }
      if (actividad.requestedOrientation != pedida) actividad.requestedOrientation = pedida
    }.runOnQueue(Queues.MAIN)

    // Zonas seguras en dp (Tarea 9c): barra de estado, recorte de la cámara y barra de navegación,
    // para que nada quede tapado. Se usa esto y no react-native-safe-area-context porque su código
    // C++ generado no compila en esta PC: la ruta pasa de 300 caracteres y el ninja del NDK falla.
    // WindowInsets.getInsets y Type desde la API 30; antes, systemWindowInset* (deprecado).
    // Son los valores del momento: al girar, JS los vuelve a pedir.
    // Tarea 9i: además, desde la primera lectura se avisa cada cambio con el evento onZonas (Zonas.kt).
    AsyncFunction("zonasSeguras") {
      val actividad = appContext.currentActivity ?: throw IllegalStateException("Sin actividad.")
      Zonas.escuchar(actividad) { z -> sendEvent("onZonas", z) }
      Zonas.leer(actividad)
    }.runOnQueue(Queues.MAIN)

    // --- Etapa 3a: la parroquia elegida y su copia guardada ---

    // La plataforma y la parroquia de la capa y del panel. Si cambió y la capa existe, se recarga.
    AsyncFunction("fijarParroquia") { origen: String, slug: String ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Copias.preparar(ctx)
      if (Copias.fijar(origen, slug) && Capa.creada) {
        Capa.olvidarEstado()
        Capa.recargar()
      }
    }.runOnQueue(Queues.MAIN)

    // Cierre de sesión: no queda nada de la cuenta anterior. Rechaza EN_VIVO antes de tocar nada.
    // Motor.terminar() es seguro sin transmisión (OnDestroy lo llama igual): corta el servicio y el zoom.
    AsyncFunction("limpiarTodo") {
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Copias.olvidarParroquia()
      Motor.terminar()
      // Sin esto, la próxima cuenta recibiría el estado del panel de la anterior al cargar sus escenas.
      Capa.olvidarEstado()
      Capa.liberar()
      WebStorage.getInstance().deleteAllData()
      CookieManager.getInstance().apply {
        removeAllCookies(null)
        flush()
      }
      // La caché HTTP es de todo el proceso: se vacía con un WebView temporal.
      WebView(ctx).apply {
        clearCache(true)
        destroy()
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("fijarEnVivo") { enVivo: Boolean ->
      Copias.fijarEnVivo(enVivo)
    }

    // Baja la copia; corre en la cola de fondo (como medir). Rechaza EN_VIVO si está congelada.
    AsyncFunction("descargarCopia") { slug: String, config: String, medios: List<String> ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Copias.preparar(ctx)
      Copias.descargar(slug, config, medios)
    }

    AsyncFunction("estadoCopia") { slug: String ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Copias.preparar(ctx)
      Copias.estado(slug)
    }

    AsyncFunction("borrarCopia") { slug: String ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Copias.preparar(ctx)
      Copias.borrar(slug)
    }

    AsyncFunction("borrarCopias") {
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      Copias.preparar(ctx)
      Copias.borrarTodo()
    }

    // Archivos de datos de la app (etapa 3b): la semana y los pendientes. En la cola de fondo,
    // como descargarCopia. Se pueden usar en vivo: no hay red.
    AsyncFunction("leerDatosApp") { nombre: String ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      DatosApp.leer(ctx, nombre)
    }

    AsyncFunction("guardarDatosApp") { nombre: String, texto: String ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      DatosApp.guardar(ctx, nombre, texto)
    }

    AsyncFunction("borrarDatosApp") { prefijo: String ->
      val ctx = appContext.reactContext ?: throw IllegalStateException("Sin contexto de Android.")
      DatosApp.borrar(ctx, prefijo)
    }

    AsyncFunction("recargarEscenas") {
      Capa.recargar()
    }.runOnQueue(Queues.MAIN)

    // La primera vista es la de requireNativeView('Transmisor'): la vista previa de la cámara.
    View(TransmisorView::class) {}

    // El panel de la parroquia (etapa 3a): requireNativeView('Transmisor', 'VistaPanel').
    View(VistaPanel::class) {
      Name("VistaPanel")
      Events("onMensaje", "onCargado", "onProcesoCaido")
      Prop("url") { view: VistaPanel, url: String -> view.fijarUrl(url) }
      Prop("origen") { view: VistaPanel, origen: String -> view.fijarOrigen(origen) }
      Prop("scriptAlCargar") { view: VistaPanel, script: String -> view.fijarScript(script) }
      OnViewDidUpdateProps { view: VistaPanel -> view.aplicar() }
      OnViewDestroys { view: VistaPanel -> view.destruir() }
      // Las funciones de vista corren en el hilo principal (ViewDefinitionBuilder.build).
      AsyncFunction("inyectar") { view: VistaPanel, script: String -> view.inyectar(script) }
    }
  }
}
