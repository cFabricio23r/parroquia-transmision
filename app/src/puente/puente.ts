// Puente entre la app y el panel de la parroquia (`https://<plataforma>/<slug>/panel.html?modo=app&diseno=2&tema=…`,
// en la vista nativa VistaPanel). El panel guarda su estado en localStorage['pev_<slug>_estado_v1'];
// la app lo lee cada 1000 ms con scriptPanel(slug) y se lo pasa a la capa con actualizarEstado(json).
// Ese estado nunca lleva la clave: la clave vive solo en Ajustes (expo-secure-store).
import type { NombreTema } from '../componentes/tema';
import { ESCENAS_VALIDAS, type Escena } from '../estado/transmision';
import { SEMANA } from '../semana/nucleo';
import { esSlugValido, esUrlPermitida, urlDePagina } from '../plataforma/direcciones';

/** La clave del estado del panel de esa parroquia. Lanza si el slug no es válido. */
export function claveEstado(slug: string): string {
  if (!esSlugValido(slug)) throw new Error('slug inválido');
  return 'pev_' + slug + '_estado_v1';
}

/** El panel en modo app con el diseño nuevo. Un panel viejo ignora `diseno` y `tema` y se ve como antes. */
export function urlPanel(origen: string, slug: string, tema: NombreTema): string {
  return urlDePagina(origen, slug, `panel.html?modo=app&diseno=2&tema=${tema === 'claro' ? 'claro' : 'oscuro'}`);
}

/**
 * La dirección del panel solo cuando lo nativo ya sabe la parroquia (`fijarParroquia` terminó).
 * Antes, Interceptor.kt no tiene origen y responde 403 vacío: el WebView muestra «Página web no
 * disponible» y no vuelve a intentar, porque la dirección no cambia.
 */
export function urlPanelSiLista(origen: string, slug: string, lista: boolean, tema: NombreTema): string | null {
  return lista ? urlPanel(origen, slug, tema) : null;
}

/** true si el mensaje viene del origen exacto de la plataforma (nunca de los assets ni de otro). */
export function esMensajeDelPanel(url: string | undefined, origen: string): boolean {
  if (typeof url !== 'string' || url.startsWith('file:')) return false;
  return esUrlPermitida(url, origen);
}

/**
 * Cada 1000 ms, si el estado guardado de la parroquia cambió, lo manda a la app como
 * {tipo:'estado', json}. Lo corre lo nativo al terminar de cargar la página.
 */
export function scriptPanel(slug: string): string {
  // claveEstado valida el slug: en el script nunca entra un texto armado con otra cosa.
  const clave = claveEstado(slug);
  return `(function () {
  var ultimo = null;
  function revisar() {
    var json = null;
    try { json = window.localStorage.getItem('${clave}'); } catch (e) { json = null; }
    if (typeof json !== 'string' || json === ultimo) return;
    ultimo = json;
    try { window.ReactNativeWebView.postMessage(JSON.stringify({ tipo: 'estado', json: json })); } catch (e) {}
  }
  revisar();
  setInterval(revisar, 1000);
})();
true;`;
}

/**
 * Preparar, parado: avisa a la app cuando el panel se desliza, para plegar la vista previa y las escenas.
 * - {tipo:'deslizado', abajo:true} al pasar de arriba a más de 24 px, en la página o en una lista interna.
 * - {tipo:'deslizado', abajo:false} solo al jalar hacia abajo estando arriba de todo: al plegar, el panel
 *   crece y puede quedar sin nada que deslizar, así que «volvió arriba» no sirve de señal.
 * La app llama window.pevPlegado(false) cuando despliega por su cuenta (un toque en la franja).
 */
export const SCRIPT_AVISAR_DESLIZADO = `(function () {
  var plegado = false, blanco = null, antes = 0, y0 = 0, arriba = false;
  function enviar(abajo) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify({ tipo: 'deslizado', abajo: abajo })); } catch (e) {}
  }
  function estaArriba() { return !blanco || !(blanco.scrollTop > 0); }
  document.addEventListener('scroll', function (e) {
    var el = e && e.target === document ? document.scrollingElement : e && e.target;
    if (!el || !(el.scrollHeight > el.clientHeight + 24)) return;
    var y = el.scrollTop || 0;
    if (el !== blanco) { blanco = el; antes = 0; }
    if (!plegado && antes <= 24 && y > 24) { plegado = true; enviar(true); }
    antes = y;
  }, true);
  document.addEventListener('touchstart', function (e) {
    var t = e && e.touches && e.touches[0];
    y0 = t ? t.clientY : 0;
    arriba = estaArriba();
  }, { passive: true, capture: true });
  document.addEventListener('touchend', function (e) {
    var t = e && e.changedTouches && e.changedTouches[0];
    if (!plegado || !arriba || !t || !estaArriba() || t.clientY - y0 <= 40) return;
    plegado = false; antes = 0; enviar(false);
  }, { passive: true, capture: true });
  window.pevPlegado = function (v) { plegado = !!v; };
})();
true;`;

/** La app desplegó por su cuenta: el panel vuelve a avisar la próxima vez que se deslice desde arriba. */
export const SCRIPT_DESPLEGADO = 'window.pevPlegado && window.pevPlegado(false); true;';

/** Cambia el modo del panel sin recargarlo. Un panel viejo no tiene la función: no pasa nada. */
export function SCRIPT_TEMA(tema: NombreTema): string {
  if (tema !== 'oscuro' && tema !== 'claro') return 'true;';
  return `window.fijarTemaApp && window.fijarTemaApp('${tema}'); true;`;
}

/** Al iniciar una transmisión: olvida los rótulos que salieron y pasa a En vivo. En un panel viejo, solo pasa a En vivo. */
export const SCRIPT_INICIAR_TRANSMISION =
  "(function () { if (typeof window.iniciarTransmisionApp === 'function') { window.iniciarTransmisionApp(); return; } " +
  "var b = document.getElementById('tab-vivo'); if (b) b.click(); })(); true;";

/** Tras una recarga al aire, el panel pasa solo a la pestaña En vivo (sin olvidar los rótulos que salieron). */
export const SCRIPT_IR_A_EN_VIVO =
  "(function () { var b = document.getElementById('tab-vivo'); if (b) b.click(); })(); true;";

/** Al terminar, el panel vuelve a Preparar, listo para la próxima transmisión (spec, pantalla 1). */
export const SCRIPT_IR_A_PREPARAR =
  "(function () { if (typeof window !== 'undefined' && typeof window.irAPrepararApp === 'function') { window.irAPrepararApp(); return; } " +
  "var b = document.getElementById('tab-preparar'); if (b) b.click(); })(); true;";

/** 'aire': transmitiendo. 'ensayo': en Preparar, los rótulos se prueban en la vista previa. 'antes': solo se prepara. */
export type ModoPanel = 'aire' | 'ensayo' | 'antes';
const MODOS: readonly ModoPanel[] = ['aire', 'ensayo', 'antes'];

/**
 * Le dice al panel en qué momento y en qué escena está la app: fuera de Cámara bloquea los rótulos (Tarea 2b), salvo en
 * el ensayo, donde tocar uno pide Cámara. Un panel viejo no sabe de momentos: fuera del aire cree estar en Inicio.
 */
export function SCRIPT_ESCENA(escena: Escena, modo: ModoPanel): string {
  // Solo se inyectan los nombres conocidos: nunca un texto armado con otra cosa.
  if (!ESCENAS_VALIDAS.includes(escena) || !MODOS.includes(modo)) return 'true;';
  const sinModo = modo === 'aire' ? escena : 'inicio';
  return (
    `(function () { var nuevo = typeof window.fijarModoApp === 'function'; if (nuevo) window.fijarModoApp('${modo}'); ` +
    `if (window.fijarEscenaApp) window.fijarEscenaApp(nuevo ? '${escena}' : '${sinModo}'); })(); true;`
  );
}

/** «Agregar a la semana» en el panel. */
export type MensajeAgregar = { tipo: 'agregar-semana'; fecha: string; hora: string; json: string };

/** La app sabe agregar a la semana: el panel muestra el botón. Un panel viejo no tiene la función. */
export const SCRIPT_PERMITIR_AGREGAR = 'window.permitirAgregarSemana && window.permitirAgregarSemana(); true;';

/** Lo que se cambie en el panel ya no se guarda en ninguna transmisión: el panel lo dice. */
export const SCRIPT_SUELTA = 'window.semanaSueltaApp && window.semanaSueltaApp(); true;';

/** Se usa una transmisión: el aviso anterior ya no vale. */
export const SCRIPT_EN_USO = 'window.semanaEnUsoApp && window.semanaEnUsoApp(); true;';

/** Lo que se le contesta al panel: si se agregó. `motivo` 'tipo': falta bajar ese tipo de la parroquia. */
export function SCRIPT_AGREGADA(ok: boolean, motivo?: 'tipo'): string {
  return `window.semanaAgregadaApp && window.semanaAgregadaApp(${ok ? 'true' : 'false'}${motivo === 'tipo' ? ", 'tipo'" : ''}); true;`;
}

/** Si el cambio hecho en el panel quedó guardado en el celular: si no, el panel lo dice. */
export function SCRIPT_GUARDADA(ok: boolean): string {
  return `window.semanaGuardadaApp && window.semanaGuardadaApp(${ok ? 'true' : 'false'}); true;`;
}

/**
 * Lee un mensaje del panel: {tipo:'estado', json: texto}, {tipo:'escena', escena:'camara'} («Ir a Cámara»; solo esa
 * escena) o {tipo:'agregar-semana', fecha, hora, json} («Agregar a la semana»: el día, la hora y el estado del panel).
 * Da null ante cualquier otra cosa.
 */
export function leerMensaje(
  data: string,
): { tipo: 'estado'; json: string } | { tipo: 'escena'; escena: 'camara' } | { tipo: 'deslizado'; abajo: boolean } | MensajeAgregar | null {
  let m: unknown;
  try {
    m = JSON.parse(data);
  } catch {
    return null;
  }
  if (typeof m !== 'object' || m === null || Array.isArray(m)) return null;
  const { tipo, json, escena, fecha, hora, abajo } = m as {
    abajo?: unknown;
    tipo?: unknown;
    json?: unknown;
    escena?: unknown;
    fecha?: unknown;
    hora?: unknown;
  };
  if (tipo === 'deslizado') return typeof abajo === 'boolean' ? { tipo: 'deslizado', abajo } : null;
  if (tipo === 'escena') return escena === 'camara' ? { tipo: 'escena', escena: 'camara' } : null;
  if (tipo === 'agregar-semana') {
    if (!SEMANA.esFecha(fecha) || typeof hora !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora) || typeof json !== 'string') return null;
    return { tipo: 'agregar-semana', fecha: fecha as string, hora, json };
  }
  if (tipo !== 'estado' || typeof json !== 'string') return null;
  return { tipo: 'estado', json };
}
