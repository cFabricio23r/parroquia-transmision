/* Control desde el celular (2026-12-04). Solo lo carga el panel del dock de OBS.
   El panel se conecta al servidor WebSocket de OBS de esta misma PC y habla con la app por
   BroadcastCustomEvent: el celular manda órdenes y el panel contesta con su lista de rótulos.
   El panel sigue siendo el único que escribe el estado. Sin DOM: lo de la página vive en panel.html.
   La contraseña de OBS nunca va en un mensaje, en un texto de estado ni en la consola. */

const CONTROL_PEV = 1;

/* ---------- mensajes (puros) ---------- */

/* Lo que el panel le cuenta al celular. `rotulos`: [{ id, nombre, texto, falta }]. */
function mensajeEstado(slug, rotulos, alAire, sigue, salieron) {
  return {
    pev: CONTROL_PEV, parroquia: slug, de: 'panel', tipo: 'estado',
    rotulos: (rotulos || []).map((r) => ({ id: String(r.id), nombre: String(r.nombre || ''), texto: String(r.texto || ''), falta: !!r.falta })),
    alAire: alAire || null,
    sigue: sigue || null,
    salieron: Array.from(salieron || []).filter((x) => typeof x === 'string')
  };
}

/* eventData de un CustomEvent -> la orden del celular, o null si no es para este panel.
   Nunca lanza: por el mismo canal puede llegar cualquier cosa de otra herramienta. */
function leerOrden(d, slug) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  if (d.pev !== CONTROL_PEV || d.parroquia !== slug || d.de !== 'celular') return null;
  if (d.tipo === 'hola') return { hola: true };
  if (d.tipo !== 'orden') return null;
  if (d.orden === 'siguiente' || d.orden === 'ocultar') return { orden: d.orden };
  if (d.orden === 'mostrar' && typeof d.id === 'string' && d.id) return { orden: 'mostrar', id: d.id };
  return null;
}

function base64DeBytes(bytes) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
    s += A[(n >> 18) & 63] + A[(n >> 12) & 63] + (i + 1 < b.length ? A[(n >> 6) & 63] : '=') + (i + 2 < b.length ? A[n & 63] : '=');
  }
  return s;
}

/* obs-websocket 5: base64(sha256(base64(sha256(clave + salt)) + challenge)). `sha256(texto)` -> promesa con los bytes. */
function autenticarObs(clave, salt, challenge, sha256) {
  return Promise.resolve(sha256(clave + salt))
    .then((a) => sha256(base64DeBytes(a) + challenge))
    .then(base64DeBytes);
}

/* ---------- la conexión del panel con OBS ---------- */

const CONTROL_URL = 'ws://localhost:4455';
const CONTROL_REINTENTOS_MS = [1000, 2000, 4000, 8000, 15000];
const CONTROL_CLAVE_MALA = 4009;   // código de cierre de obs-websocket: AuthenticationFailed

/* crearControlObs({ slug, crearSocket(url), sha256(texto), esperar(ms, f) -> cancelar, alOrden(orden), alEstado(estado) })
   estado(): 'apagado' | 'conectando' | 'conectado' | 'falta_clave' | 'clave_mala' | 'sin_obs' | 'sin_cifrado'
   falta_clave, clave_mala y sin_cifrado no reintentan: hace falta que alguien haga algo en el panel. */
function crearControlObs(o) {
  let estado = 'apagado';
  let socket = null;
  let clave = null;
  let activo = false;        // false: nadie pidió conectar, o hay que esperar a la persona
  let identificado = false;
  let intento = 0;
  let cancelarEspera = null;
  let pedidos = 0;

  function poner(e) {
    if (e === estado) return;
    estado = e;
    try { o.alEstado && o.alEstado(e); } catch (err) {}
  }
  function soltar() {
    if (cancelarEspera) { cancelarEspera(); cancelarEspera = null; }
    const s = socket;
    socket = null; identificado = false;
    if (s) { try { s.close(); } catch (err) {} }
  }
  function parar(e) { activo = false; soltar(); poner(e); }
  function identificar(s, auth) {
    const d = { rpcVersion: 1, eventSubscriptions: 5 };   // 1: avisos generales, donde viaja CustomEvent; 4: escenas
    if (auth) d.authentication = auth;
    try { s.send(JSON.stringify({ op: 1, d })); } catch (err) {}
  }
  function alMensaje(s, texto) {
    if (s !== socket) return;
    let m;
    try { m = JSON.parse(texto); } catch (err) { return; }
    if (!m || typeof m !== 'object' || !m.d || typeof m.d !== 'object') return;
    if (m.op === 0) {
      const a = m.d.authentication;
      if (!a) { identificar(s, null); return; }
      if (!clave) { parar('falta_clave'); return; }
      autenticarObs(clave, String(a.salt), String(a.challenge), o.sha256).then(
        (auth) => { if (s === socket) identificar(s, auth); },
        () => { if (s === socket) parar('sin_cifrado'); }
      );
    } else if (m.op === 2) {
      identificado = true; intento = 0; poner('conectado');
    } else if (m.op === 5 && m.d.eventType === 'CustomEvent') {
      const orden = leerOrden(m.d.eventData, o.slug);
      if (orden) { try { o.alOrden && o.alOrden(orden); } catch (err) {} }
    } else if (m.op === 5 && m.d.eventType === 'CurrentProgramSceneChanged') {
      // La escena al aire cambió, la haya cambiado el celular, OBS o un atajo.
      try { o.alCambioDeEscena && o.alCambioDeEscena(); } catch (err) {}
    }
  }
  function alCierre(s, codigo) {
    if (s !== socket) return;
    socket = null; identificado = false;
    if (!activo) return;
    if (codigo === CONTROL_CLAVE_MALA) { activo = false; poner('clave_mala'); return; }
    poner('sin_obs');
    const ms = CONTROL_REINTENTOS_MS[Math.min(intento, CONTROL_REINTENTOS_MS.length - 1)];
    intento++;
    cancelarEspera = o.esperar(ms, () => { cancelarEspera = null; if (activo) abrir(); });
  }
  function abrir() {
    let s;
    try { s = o.crearSocket(CONTROL_URL); } catch (err) { socket = {}; alCierre(socket, 0); return; }
    socket = s;
    s.onmessage = (e) => alMensaje(s, e && e.data);
    s.onclose = (e) => alCierre(s, e && e.code);
    s.onerror = () => {};
  }
  return {
    conectar(nueva) {
      soltar();
      clave = nueva || null; activo = true; intento = 0;
      poner('conectando');
      abrir();
    },
    cerrar() { parar('apagado'); },
    publicar(eventData) {
      if (!identificado || !socket) return;
      pedidos++;
      try { socket.send(JSON.stringify({ op: 6, d: { requestType: 'BroadcastCustomEvent', requestId: 'pev-' + pedidos, requestData: { eventData } } })); } catch (err) {}
    },
    estado: () => estado
  };
}
