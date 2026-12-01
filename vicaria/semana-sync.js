/* Sesión y sincronización del panel de la PC con la nube: las Transmisiones de la semana, la lista que comparten la
   web, OBS y la app. Se carga en panel.html después de parroquia.js, comun.js, nube.js y nube-cliente.js. No pinta
   nada: el panel le dice qué hacer cuando cambia el estado. Lo que se sube y se baja está en semana-panel.js.

   - La copia local manda: el panel siempre pinta lo que hay en localStorage y la nube solo la actualiza.
   - Nunca bloquea la interfaz: todo va en segundo plano. Con En vivo abierta no sincroniza solo.
   - En la app (.modo-app) no hace nada: la app sincroniza de forma nativa y el panel nunca ve tokens.
   - Dos paneles abiertos en la misma PC no suben dos veces lo mismo: hay un candado en localStorage que
     vence a los 30 s.

   sincronizarSemana() devuelve:
   - 'ok';
   - 'sin-sesion': nunca se entró en este panel (o se apretó Salir);
   - 'sesion-cerrada': había sesión y el servidor la rechazó o venció, o PostgREST dijo 403 (la cuenta ya no
     puede con esta parroquia): se recuerda hasta entrar o salir. La cola se conserva entera;
   - 'sin-conexion': no hubo respuesta (sin red);
   - 'error-servidor': hubo respuesta pero falló (5xx, 408, 425, 429, error de Auth al renovar…). Igual que sin
     conexión, corta y conserva la cola: nada pasa a rechazado por esto;
   - 'ocupado': otro panel de esta PC está sincronizando. */

const CLAVE_CANDADO_SYNC = claveDe('guardadas_candado');
const CLAVE_ULTIMA_FIRMA = claveDe('guardadas_ultima_firma');
const CLAVE_SESION_CERRADA = claveDe('guardadas_sesion_cerrada');   // el servidor cerró la sesión: se dice hasta entrar o salir (los nombres vienen de antes)
const VENCE_CANDADO_MS = 30000;
const ESPERA_CANDADO_MS = 150;       // escribe, espera y relee: si otro panel escribió después, gana ese
const DEMORA_TRAS_CAMBIO_MS = 1500;
const CADA_SYNC_MS = 120000;
const REINTENTO_OCUPADO_MS = 5000;

const TEXTO_SYNC = {
  ok: 'Sincronizado',
  'sin-conexion': 'Sin conexión. Se usa lo último que bajó.',
  'error-servidor': 'No se pudo sincronizar. Se vuelve a intentar solo.',
  guardando: 'Guardando…',
  'sin-sesion': '',   // lo dice la sección
  'sesion-cerrada': 'Se cerró tu sesión. Entrá de nuevo para actualizar la semana.'
};

const _syncYo = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
let _syncSalidas = 0;          // sube al entrar o salir: una sincronización de antes no cierra la sesión
let _syncParroquiaId = null;   // de la sesión actual; se olvida al salir
let _syncEnCurso = null;
let _syncOtraVez = false;
let _syncTimer = null;
let _syncOpciones = { alEstado() {}, alCambiar() {}, alSalir() {}, enVivo: () => false };

function _syncModoApp() {
  try { return !!(document.documentElement && document.documentElement.classList.contains('modo-app')); } catch (e) { return false; }
}

function _syncLeer(clave) {
  try { return JSON.parse(localStorage.getItem(clave) || 'null'); } catch (e) { return null; }
}
function _syncEscribir(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); return true; } catch (e) { return false; }
}

/* Sin sesión: ¿la cerró el servidor (y hay que decirlo) o nunca se entró? */
function _syncSinSesion() {
  return _syncLeer(CLAVE_SESION_CERRADA) ? 'sesion-cerrada' : 'sin-sesion';
}
function _syncOlvidarCierre() {
  try { localStorage.removeItem(CLAVE_SESION_CERRADA); } catch (e) {}
}

/* ---------- ¿Hay cambios que no están en la semana? ---------- */
const _SYNC_CAMPOS_DE_AIRE = ['rotulo', 'rotuloHasta', 'rotuloDesde'];

function _syncOrdenado(v) {
  if (Array.isArray(v)) return v.map(_syncOrdenado);
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).sort().forEach((k) => { if (v[k] !== undefined) o[k] = _syncOrdenado(v[k]); });
    return o;
  }
  return v;
}

/* Firma de un estado sin el rótulo al aire, que no depende del orden de las claves. */
function firmaEstado(e) {
  const copia = Object.assign({}, e || {});
  _SYNC_CAMPOS_DE_AIRE.forEach((c) => { delete copia[c]; });
  return JSON.stringify(_syncOrdenado(copia));
}

/* Se llama al usar una transmisión de la semana y al guardarse en ella un cambio: ese es el estado «sin cambios». */
function anotarFirmaGuardada(s) {
  try { localStorage.setItem(CLAVE_ULTIMA_FIRMA, firmaEstado(s)); } catch (e) {}
}

/* true si `s` no es lo último que se usó de la semana o se guardó en ella. */
function hayCambiosSinGuardar(s) {
  let ultima = null;
  try { ultima = localStorage.getItem(CLAVE_ULTIMA_FIRMA); } catch (e) {}
  return ultima !== firmaEstado(s);
}

/* ---------- Candado entre paneles ---------- */

async function _syncTomarCandado() {
  const c = _syncLeer(CLAVE_CANDADO_SYNC);
  if (c && c.dueno !== _syncYo && typeof c.vence === 'number' && c.vence > Date.now()) return false;
  if (!_syncEscribir(CLAVE_CANDADO_SYNC, { dueno: _syncYo, vence: Date.now() + VENCE_CANDADO_MS })) return false;
  await new Promise((r) => setTimeout(r, ESPERA_CANDADO_MS));
  const d = _syncLeer(CLAVE_CANDADO_SYNC);
  return !!d && d.dueno === _syncYo;
}
function _syncSoltarCandado() {
  const c = _syncLeer(CLAVE_CANDADO_SYNC);
  if (c && c.dueno === _syncYo) { try { localStorage.removeItem(CLAVE_CANDADO_SYNC); } catch (e) {} }
}

/* ---------- Errores ---------- */

/* Ante un error de la nube: cortar o, si es la respuesta de PostgREST a esta transmisión (un 4xx), null = rechazar.
   Se corta (y la cola se conserva) sin red, sin sesión, con un 5xx, si falló Auth al renovar (origen 'auth':
   no habla de esta transmisión) o con un 408, 425 o 429 (plazo, «muy temprano» o límite de pedidos: pasajeros).
   Sin respuesta es 'sin-conexion'; con respuesta (5xx, 408, 425, 429, Auth) es 'error-servidor'.
   Un 403 de PostgREST ('permiso') es de la cuenta, no de esta transmisión: corta como sesión cerrada. */
const _SYNC_PASAJEROS = [408, 425, 429];
function _syncCorte(r) {
  const e = r.error;
  if (e.tipo === 'sin-conexion') return e.estado === undefined ? 'sin-conexion' : 'error-servidor';
  if (e.tipo === 'sesion' || e.tipo === 'permiso') return 'sin-sesion';   // _syncCorrer cierra la sesión
  if (e.origen === 'auth' || _SYNC_PASAJEROS.includes(e.estado)) return 'error-servidor';
  return null;
}

/* ---------- Una sincronización ---------- */

async function _syncCorrer() {
  if (!SLUG || (typeof PARROQUIA_NO_EXISTE !== 'undefined' && PARROQUIA_NO_EXISTE)) return 'sin-sesion';
  if (!leerSesionNube()) return _syncSinSesion();
  const salidas = _syncSalidas;
  const r = await _syncCorrerConSesion();
  if (r !== 'sin-sesion') return r;
  if (salidas !== _syncSalidas) return leerSesionNube() ? 'ocupado' : _syncSinSesion();   // se salió (o se entró de nuevo) en este panel: no la cerró el servidor
  // Empezó con sesión y el servidor la rechazó, venció o dio 403: se recuerda para decirlo y se borra.
  // Si la borra este panel (401 aun renovada, 403), la marca va ANTES: los otros docks la leen ya en el evento
  // storage de la sesión. Si la borró renovarNube (refresh rechazado), la sesión ya no estaba al escribir la
  // marca: los otros docks se enteran por el evento storage de la marca (ver iniciarSincronizacion).
  _syncEscribir(CLAVE_SESION_CERRADA, { cuando: Date.now() });
  salirNube();
  return 'sesion-cerrada';
}

async function _syncCorrerConSesion() {
  if (!(await _syncTomarCandado())) return 'ocupado';
  try {
    if (!_syncParroquiaId) {
      const r = await parroquiaIdNube(SLUG);
      // 'permiso' (la cuenta ya no es de esta parroquia) corta como sin-sesion: _syncCorrer cierra la sesión.
      if (!r.ok) return _syncCorte(r) || 'error-servidor';
      _syncParroquiaId = r.valor;
    }
    const pid = _syncParroquiaId;
    // Sin semana.js o semana-panel.js no hay qué subir ni bajar.
    if (typeof haySemanaPanel === 'function' && haySemanaPanel()) {
      if (hayPendientesSemana()) _syncAvisar('guardando');
      const subida = await subirSemanaPanel(pid);
      if (subida) return subida;
      const bajada = await bajarSemanaPanel(pid);
      if (!bajada.ok) return _syncCorte(bajada) || 'error-servidor';
      try { _syncOpciones.alCambiar(); } catch (e) {}
    }
    _syncAvisar('ok');
    return 'ok';
  } finally {
    _syncSoltarCandado();
  }
}

function _syncAvisar(estado, texto) {
  try { _syncOpciones.alEstado(estado, texto || TEXTO_SYNC[estado] || ''); } catch (e) {}
}

/* Corre una sincronización. Si ya hay una en curso en este panel, devuelve esa misma y, al terminar, corre
   otra (así sube también lo que cambió mientras tanto). */
function sincronizarSemana() {
  if (_syncModoApp()) return Promise.resolve('sin-sesion');
  if (_syncEnCurso) { _syncOtraVez = true; return _syncEnCurso; }
  const enCurso = (async () => {
    let r;
    try { r = await _syncCorrer(); } catch (e) { r = 'sin-conexion'; }
    if (r === 'sin-sesion' || r === 'sesion-cerrada') { _syncParroquiaId = null; _syncAvisar(r); }
    else if (r === 'sin-conexion' || r === 'error-servidor') _syncAvisar(r);
    else if (r === 'ocupado') programarSincronizacion(REINTENTO_OCUPADO_MS);   // otro panel está subiendo
    return r;
  })();
  _syncEnCurso = enCurso;
  enCurso.then(() => {
    _syncEnCurso = null;
    if (_syncOtraVez) { _syncOtraVez = false; programarSincronizacion(0); }
  });
  return enCurso;
}

/* Sincroniza dentro de `ms` (por defecto 1,5 s, después de un cambio). Varios pedidos seguidos hacen uno solo. Con En
   vivo abierta no: lo que quedó en la cola sube al volver a Preparar (el panel lo pide) o en la próxima. */
function programarSincronizacion(ms) {
  if (_syncModoApp()) return;
  clearTimeout(_syncTimer);
  _syncTimer = setTimeout(() => { if (!_syncOpciones.enVivo() && haySesionPanel()) sincronizarSemana(); }, ms === undefined ? DEMORA_TRAS_CAMBIO_MS : ms);
}

/* ---------- Entrar y salir ---------- */

const SIN_INTERNET_ENTRAR = 'No hay internet. Probá de nuevo.';
const NO_SE_PUDO_ENTRAR = 'No se pudo entrar. Probá de nuevo en un rato.';

/* El texto de un error al entrar. Sin respuesta (sin `estado`) es falta de red; con respuesta (5xx, 429, otro
   error de Auth) la red anda y falló el servidor. */
function _syncTextoAlEntrar(e) {
  if (e.tipo === 'credenciales') return 'Correo o contraseña incorrectos';
  if (e.tipo === 'permiso') return 'Esta cuenta no es de esta parroquia';
  if (e.tipo === 'sin-conexion' && e.estado === undefined) return SIN_INTERNET_ENTRAR;
  return NO_SE_PUDO_ENTRAR;
}

/* Entra con la cuenta del editor web. Devuelve { ok:true } o { ok:false, texto } con el error para el voluntario.
   `sigue()` (opcional) dice si el voluntario todavía espera (no cerró el diálogo): si ya no, la sesión que llegó
   se borra y devuelve { ok:false, cancelado:true }, sin sincronizar. */
async function entrarPanel(correo, clave, sigue) {
  if (_syncModoApp()) return { ok: false, texto: '' };
  const vigente = typeof sigue === 'function' ? sigue : () => true;
  const cancelado = () => { salirNube(); return { ok: false, texto: '', cancelado: true }; };
  const r = await entrarNube(correo, clave);
  if (!r.ok) return { ok: false, texto: _syncTextoAlEntrar(r.error) };
  if (!vigente()) return cancelado();
  const p = await parroquiaIdNube(SLUG);
  if (!vigente()) return cancelado();
  if (!p.ok) {
    salirNube();
    return { ok: false, texto: _syncTextoAlEntrar(p.error) };
  }
  _syncOlvidarCierre();
  _syncSalidas++;
  _syncParroquiaId = p.valor;
  // Lo rechazado antes se vuelve a intentar una vez.
  if (typeof haySemanaPanel === 'function' && haySemanaPanel()) reintentarRechazadosSemana();
  sincronizarSemana();
  return { ok: true };
}

/* Borra la sesión. Los cambios que no se subieron se quedan en la cola. */
function salirPanel() {
  salirNube();
  _syncSalidas++;
  _syncOlvidarCierre();
  _syncParroquiaId = null;
  try { _syncOpciones.alSalir(); } catch (e) {}
  _syncAvisar('sin-sesion');
}

function haySesionPanel() { return !_syncModoApp() && !!leerSesionNube(); }

/* El panel lo llama una vez al cargar. opciones: { alEstado(estado, texto), alCambiar() tras bajar la semana,
   alSalir(), enVivo() }.
   Con sesión sincroniza ya; después, cada 120 s y al volver la conexión, salvo con En vivo abierta. */
function iniciarSincronizacion(opciones) {
  _syncOpciones = Object.assign({}, _syncOpciones, opciones || {});
  if (_syncModoApp()) return;
  if (!haySesionPanel()) _syncAvisar(_syncSinSesion());
  else if (!_syncOpciones.enVivo()) sincronizarSemana();
  setInterval(() => { if (!_syncOpciones.enVivo() && haySesionPanel()) sincronizarSemana(); }, CADA_SYNC_MS);
  window.addEventListener('online', () => { if (!_syncOpciones.enVivo() && haySesionPanel()) sincronizarSemana(); });
  window.addEventListener('storage', (e) => {
    // Otro dock cerró la sesión: al renovar, nube-cliente la borra antes de que llegue la marca, así que
    // también se escucha la marca.
    if (e.key === CLAVE_SESION_CERRADA) { if (!haySesionPanel()) _syncAvisar(_syncSinSesion()); return; }
    if (e.key !== CLAVE_SESION_NUBE) return;   // se entró o se salió en otro panel de esta PC
    _syncParroquiaId = null;
    if (!haySesionPanel()) _syncAvisar(_syncSinSesion());
    else if (!_syncOpciones.enVivo()) sincronizarSemana();
  });
}
