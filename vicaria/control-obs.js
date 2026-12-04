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
