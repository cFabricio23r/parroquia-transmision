/* Transmisiones de la semana en el panel de la PC: la lista única que comparten la web, OBS y la app. Baja la semana,
   guarda una copia, arma lo que se ve y lo que «Usar esta» pone en el estado, y devuelve a la semana lo que se cambia.

   Se carga en panel.html después de semana.js (SEMANA) y de semana-sync.js. No pinta nada.
   - Si falta semana.js, o en la app (.modo-app, que tiene su propia lista), no hace nada.
   - La copia se reemplaza solo si llegaron los tres pedidos; se borra al salir de la cuenta.
   - Los cambios van a una cola en localStorage y suben antes de bajar, uno por uno. Gana lo último, por transmisión. */

const CLAVE_SEMANA = claveDe('semana_v1');   // { bajadaEn, fijas, series, transmisiones }
const CLAVE_SEMANA_PENDIENTES = claveDe('semana_pendientes_v1');   // los cambios que no se subieron, como la app (app/src/semana/almacen.ts)
const CLAVE_SEMANA_EN_USO = claveDe('semana_en_uso_v1');           // la puesta en el panel: lo que cambia se guarda en ella
const DIAS_SEMANA_PANEL = 6;                                       // hoy y los seis días siguientes
const _SEMP_MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

let _sempEnCurso = null;
let _sempSoltada = false;   // la que estaba en uso ya no está en la semana: el panel lo dice una vez
let _sempSalidas = 0;   // sube al salir: una bajada que empezó antes no guarda su copia

function haySemanaPanel() {
  return typeof SEMANA !== 'undefined' && !_syncModoApp();
}

const _sempDos = (n) => String(n).padStart(2, '0');

function fechaLocalPanel(d) {
  return d.getFullYear() + '-' + _sempDos(d.getMonth() + 1) + '-' + _sempDos(d.getDate());
}

/* «Actualizado el 30 nov, 17:05», en la hora de la computadora. */
function textoBajadaPanel(iso) {
  const f = new Date(iso);
  if (isNaN(f.getTime())) return '';
  return 'Actualizado el ' + f.getDate() + ' ' + _SEMP_MESES[f.getMonth()] + ', ' + _sempDos(f.getHours()) + ':' + _sempDos(f.getMinutes());
}

function leerSemanaPanel() {
  const c = _syncLeer(CLAVE_SEMANA);
  if (!_nubeEsObjeto(c) || typeof c.bajadaEn !== 'string') return null;
  return ['fijas', 'series', 'transmisiones'].every((k) => Array.isArray(c[k])) ? c : null;
}

function borrarSemanaPanel() {
  _sempSalidas++;
  try { localStorage.removeItem(CLAVE_SEMANA); } catch (e) {}
}

/* ---------- cola de cambios ---------- */

function leerPendientesSemana() {
  const l = _syncLeer(CLAVE_SEMANA_PENDIENTES);
  return Array.isArray(l) ? l.filter((p) => _nubeEsObjeto(p) && typeof p.clave === 'string' && SEMANA.esFecha(p.fecha) &&
    typeof p.hora === 'string' && typeof p.tipo === 'string' && typeof p.editadoEn === 'string' && _nubeEsObjeto(p.datos)) : [];
}
function _sempEscribir(lista) { return _syncEscribir(CLAVE_SEMANA_PENDIENTES, lista); }
function hayPendientesSemana() { return leerPendientesSemana().some((p) => !p.rechazado); }

/* La hora del cambio. Lo que se cambia ahora es posterior a lo que ya se bajó, aunque el reloj de la PC atrase: si no, la
   base lo tomaría por viejo y lo descartaría. */
function _sempDespuesDe(editadoEn, actualizadoEn) {
  const piso = Date.parse(actualizadoEn || '');
  return piso >= Date.parse(editadoEn) ? new Date(piso + 1).toISOString() : editadoEn;
}

/* Un solo pendiente por transmisión: el último. Si todavía no se creó en la nube, sigue siendo «nueva». */
function _sempAnotar(p) {
  const lista = leerPendientesSemana();
  const antes = lista.find((x) => x.clave === p.clave);
  const copia = leerSemanaPanel();
  const fila = copia && copia.transmisiones.find((t) => t && t.clave === p.clave);
  return _sempEscribir(lista.filter((x) => x.clave !== p.clave)
    .concat(Object.assign({}, p, { rechazado: false, editadoEn: _sempDespuesDe(p.editadoEn, fila && fila.actualizado_en) }, p.nueva || (antes && antes.nueva) ? { nueva: true } : {})));
}
/* Ya se subió. Si se cambió mientras tanto, queda el cambio, pero ya no hay que crearla; si se acaba de crear (`creadaEn`,
   la hora de la base), el cambio es posterior. */
function _sempQuitar(p, creadaEn) {
  _sempEscribir(leerPendientesSemana().filter((x) => !(x.clave === p.clave && x.editadoEn === p.editadoEn))
    .map((x) => (x.clave === p.clave && x.nueva ? Object.assign({}, x, { nueva: false, editadoEn: _sempDespuesDe(x.editadoEn, creadaEn) }) : x)));
}
/* Deja en la copia lo que se subió (o quita lo borrado): si la bajada que sigue falla, la lista no vuelve atrás. */
function _sempAnotarEnCopia(pid, p, borrada, creadaEn) {
  const copia = _syncLeer(CLAVE_SEMANA);
  if (!copia || !Array.isArray(copia.transmisiones)) return;
  const anterior = copia.transmisiones.find((t) => t && t.clave === p.clave);
  const otras = copia.transmisiones.filter((t) => t !== anterior);
  const fila = Object.assign({ id: null, fija_id: null, serie_id: null }, anterior, _sempFila(pid, p, 'app'));
  if (creadaEn) fila.actualizado_en = creadaEn;
  // Lo de Facebook lo conserva la base (el panel no lo manda).
  if (anterior && _nubeEsObjeto(anterior.datos) && anterior.datos.facebook && !fila.datos.facebook) fila.datos = Object.assign({}, fila.datos, { facebook: anterior.datos.facebook });
  _syncEscribir(CLAVE_SEMANA, Object.assign({}, copia, { transmisiones: borrada ? otras : otras.concat([fila]) }));
}
function _sempRechazar(p) {
  _sempEscribir(leerPendientesSemana().map((x) => (x.clave === p.clave && x.editadoEn === p.editadoEn ? Object.assign({}, x, { rechazado: true }) : x)));
}
function reintentarRechazadosSemana() {
  const l = leerPendientesSemana();
  if (l.some((p) => p.rechazado)) _sempEscribir(l.map((p) => Object.assign({}, p, { rechazado: false })));
}

/* ---------- subir ---------- */

function _sempFila(pid, p, desde) {
  const fila = { parroquia_id: pid, clave: p.clave, fecha: p.fecha, hora: p.hora, tipo: p.tipo, origen: p.origen };
  if (p.origen === 'fija') fila.fija_id = p.fijaId;
  if (p.origen === 'serie') fila.serie_id = p.serieId;
  if (p.origen === 'unica') fila.id = p.clave.slice('unica:'.length);
  return Object.assign(fila, { datos: SEMANA.limpiarDatos(p.datos), editada: true, saltada: false, actualizado_desde: desde, actualizado_en: p.editadoEn });
}

/* Manda un pedido a transmisiones y devuelve las filas que cambió. */
function _sempEscribirNube(metodo, consulta, cuerpo, prefer) {
  return conSesion(async (access) => {
    const r = await _nubeRest(access, 'transmisiones?' + consulta, {
      method: metodo, headers: { 'Content-Type': 'application/json', Prefer: prefer }, body: JSON.stringify(cuerpo)
    });
    const e = _nubeErrorRest(r);
    if (e) return e;
    const filas = _nubeJson(r.texto);
    return { ok: true, valor: Array.isArray(filas) ? filas : [] };
  });
}

/* Sube un cambio. Las de una sola vez no van por upsert: la base no deja insertarlas «desde la app» y un upsert es un
   insert. Se crean una vez (si ya está, no hace nada: reintentar no duplica) y se editan con PATCH. Recién creada, ya
   quedó como está acá: { ok:true, creadaEn }. Un PATCH sin filas es que la borraron en la web, { ok:true, borrada:true },
   o que la cuenta ya no puede con esta parroquia: eso se pregunta aparte. */
async function _sempSubirUna(pid, p) {
  const conflicto = 'on_conflict=parroquia_id,clave';
  if (p.origen !== 'unica') {
    return _sempEscribirNube('POST', conflicto, [_sempFila(pid, p, 'app')], 'resolution=merge-duplicates,return=minimal');
  }
  if (p.nueva) {
    const c = await _sempEscribirNube('POST', conflicto + '&select=actualizado_en', [_sempFila(pid, p, 'web')], 'resolution=ignore-duplicates,return=representation');
    if (!c.ok) return c;
    if (c.valor.length) return { ok: true, creadaEn: c.valor[0].actualizado_en };
  }
  const cambios = { hora: p.hora, tipo: p.tipo, datos: SEMANA.limpiarDatos(p.datos), editada: true, actualizado_desde: 'app', actualizado_en: p.editadoEn };
  const r = await _sempEscribirNube('PATCH', 'parroquia_id=eq.' + encodeURIComponent(pid) + '&clave=eq.' + encodeURIComponent(p.clave) + '&select=clave',
    cambios, 'return=representation');
  if (!r.ok || r.valor.length) return r;
  const acceso = await parroquiaIdNube(SLUG);
  return acceso.ok ? { ok: true, borrada: true } : acceso;
}

/* Sube la cola. Devuelve null, o el corte ('sin-conexion', 'sin-sesion'…) con la cola entera. */
async function subirSemanaPanel(pid) {
  if (!haySemanaPanel()) return null;
  // Un rechazo de un día que ya pasó no importa más.
  const hoy = fechaLocalPanel(new Date(Date.now()));
  const todos = leerPendientesSemana();
  const vigentes = todos.filter((p) => !(p.rechazado && p.fecha < hoy));
  if (vigentes.length < todos.length) _sempEscribir(vigentes);
  for (const p of vigentes.filter((x) => !x.rechazado)) {
    const r = await _sempSubirUna(pid, p);
    if (!r.ok) {
      const corte = _syncCorte(r);
      if (corte) return corte;
      _sempRechazar(p);
      continue;
    }
    _sempAnotarEnCopia(pid, p, r.borrada, r.creadaEn);
    _sempQuitar(p, r.creadaEn);
    const uso = leerEnUsoPanel();
    if (r.borrada && uso && uso.clave === p.clave) { soltarEnUsoPanel(); _sempSoltada = true; }
  }
  return null;
}

/* ---------- bajar ---------- */

/* Las mismas columnas y fechas que la app (app/src/semana/sincronizar.ts): esta semana y la siguiente. */
function _sempRutas(parroquiaId) {
  const desde = SEMANA.lunesDe(fechaLocalPanel(new Date(Date.now())));
  const hasta = SEMANA.sumarDias(desde, 13);
  const de = '&parroquia_id=eq.' + encodeURIComponent(parroquiaId);
  const entre = (campo, a, b) => '&and=' + encodeURIComponent('(' + campo + '.gte.' + a + ',' + campo + '.lte.' + b + ')');
  return [
    'transmisiones_fijas?select=id,dia_semana,hora,tipo,datos,activa&activa=eq.true' + de,
    'series?select=id,nombre,tipo,inicio,dias,hora,datos' + de + entre('inicio', SEMANA.sumarDias(desde, -59), hasta),
    'transmisiones?select=id,clave,fecha,hora,tipo,datos,origen,fija_id,serie_id,saltada,editada,actualizado_en,actualizado_desde' +
      de + entre('fecha', desde, hasta)
  ];
}

async function _sempBajar(parroquiaId) {
  const salidas = _sempSalidas;
  const r = await Promise.all(_sempRutas(parroquiaId).map((ruta) => conSesion((access) => _nubeLeerLista(access, ruta))));
  if (salidas !== _sempSalidas || !leerSesionNube()) return _nubeFalla('sesion');
  const falla = r.find((x) => !x.ok);
  if (falla) return falla;
  return _syncEscribir(CLAVE_SEMANA, {
    bajadaEn: new Date(Date.now()).toISOString(), fijas: r[0].valor, series: r[1].valor, transmisiones: r[2].valor
  }) ? { ok: true } : _nubeFalla('local');
}

/* Baja la semana y guarda la copia: { ok } o el error. Una sola a la vez y nunca rechaza. */
function bajarSemanaPanel(parroquiaId) {
  if (!haySemanaPanel()) return Promise.resolve(_nubeFalla('local'));
  if (_sempEnCurso) return _sempEnCurso;
  _sempEnCurso = _sempBajar(parroquiaId).catch(() => _nubeFalla('local')).then((r) => { _sempEnCurso = null; return r; });
  return _sempEnCurso;
}

/* Los tipos que ofrece la parroquia, con sus campos. */
function tiposSemanaPanel() {
  return SEMANA.tiposDisponibles(SEMANA.tiposParaCampos(TIPOS, ORDEN_TIPOS), PARROQUIA.tipos);
}

/* Las transmisiones de la copia más las agregadas aquí que todavía no están en la nube. */
function _sempConNuevas(transmisiones, pendientes) {
  const hay = new Set(transmisiones.map((t) => t.clave));
  return transmisiones.concat(pendientes.filter((p) => p.nueva && !hay.has(p.clave)).map((p) => ({
    id: p.clave.slice('unica:'.length), clave: p.clave, fecha: p.fecha, hora: p.hora, tipo: p.tipo, datos: p.datos, origen: 'unica',
    fija_id: null, serie_id: null, saltada: false, editada: false, actualizado_en: null, actualizado_desde: null
  })));
}

/* Cada transmisión con su cambio sin subir (las reglas de app/src/semana/pendientes.ts): gana lo último. */
function _sempCombinar(items, pendientes) {
  const por = new Map(pendientes.map((p) => [p.clave, p]));
  return items.map((i) => {
    const p = por.get(i.clave);
    if (!p || (!p.rechazado && Date.parse(i.actualizadoEn) > Date.parse(p.editadoEn))) return Object.assign({}, i, { pendiente: false, rechazado: false });
    if (p.rechazado) return Object.assign({}, i, { pendiente: false, rechazado: true });
    return Object.assign({}, i, { hora: p.hora, tipo: p.tipo, datos: p.datos, editada: true, pendiente: true, rechazado: false });
  });
}

/* Las de hoy y las de los seis días siguientes (cruza el domingo), sin las saltadas y con lo que falta subir. */
function itemsSemanaPanel(copia, hoy) {
  if (!copia || !haySemanaPanel()) return { hoy: [], proximos: [] };
  const pendientes = leerPendientesSemana();
  const lunes = SEMANA.lunesDe(hoy);
  const transmisiones = _sempConNuevas(copia.transmisiones, pendientes);
  const armar = (l) => SEMANA.armarSemana({ lunes: l, fijas: copia.fijas, series: copia.series, transmisiones });
  const hasta = SEMANA.sumarDias(hoy, DIAS_SEMANA_PANEL);
  const todas = _sempCombinar(armar(lunes).concat(armar(SEMANA.sumarDias(lunes, 7))), pendientes)
    .filter((i) => !i.saltada && i.fecha >= hoy && i.fecha <= hasta);
  return { hoy: todas.filter((i) => i.fecha === hoy), proximos: todas.filter((i) => i.fecha !== hoy) };
}

/* El estado del panel con esa transmisión: vuelve a lo predeterminado lo de la transmisión y pone lo suyo, igual que
   la app (app/src/semana/usar.ts). El rótulo queda en «ninguno». No toca el estado que recibe. */
function estadoDeSemanaPanel(item, tipo, estado) {
  const copiar = (x) => JSON.parse(JSON.stringify(x));
  const parche = SEMANA.parcheDePanel(item, tipo);
  const b = copiar(estado);
  parche.limpiar.forEach((k) => {
    if (Object.prototype.hasOwnProperty.call(PREDETERMINADO, k)) b[k] = copiar(PREDETERMINADO[k]); else delete b[k];
  });
  const s = normalizarEstado(Object.assign(b, copiar(parche.poner)));
  s.rotulo = 'ninguno';
  s.rotuloHasta = 0;
  return s;
}

/* ---------- la que está en uso ---------- */

function leerEnUsoPanel() {
  const u = _syncLeer(CLAVE_SEMANA_EN_USO);
  return _nubeEsObjeto(u) && typeof u.clave === 'string' && typeof u.tipo === 'string' && typeof u.hora === 'string' && SEMANA.esFecha(u.fecha) ? u : null;
}
function soltarEnUsoPanel() {
  try { localStorage.removeItem(CLAVE_SEMANA_EN_USO); } catch (e) {}
}
/* true una sola vez si la que estaba en uso dejó de estar en la semana. */
function semanaSoltadaPanel() {
  const r = _sempSoltada;
  _sempSoltada = false;
  return r;
}
const _sempFirma = (datos) => JSON.stringify(_syncOrdenado(datos));
const _sempCampos = (tipo) => JSON.stringify(SEMANA.camposDeTipo(tipo).map((c) => c.ruta).concat(tipo.datos.includes('dia') ? ['dia'] : []));

/* Lo que se cambie desde ahora en el panel se guarda en esta transmisión. */
function ponerEnUsoPanel(item, tipo, estado) {
  return _syncEscribir(CLAVE_SEMANA_EN_USO, {
    clave: item.clave, fecha: item.fecha, hora: item.hora, tipo: item.tipo, origen: item.origen, fijaId: item.fijaId, serieId: item.serieId,
    firma: _sempFirma(SEMANA.datosDeEstado(estado, tipo)), campos: _sempCampos(tipo)
  });
}

/* La parroquia cambió los campos del tipo en uso: lo que hay en el panel (ya guardado) pasa a ser lo «sin cambios», para
   que el campo nuevo no parezca algo que se escribió acá. */
function refirmarEnUsoPanel(estado) {
  const u = haySemanaPanel() ? leerEnUsoPanel() : null;
  const tipo = u && u.campos && estado.tipo === u.tipo ? SEMANA.tipoDeClave(tiposSemanaPanel(), u.tipo) : null;
  if (tipo && u.campos !== _sempCampos(tipo)) ponerEnUsoPanel(u, tipo, estado);
}

/* El panel guardó `estado`. Si cambió algo de la transmisión en uso, queda en la cola: 'guardado'. Con otro tipo, o si
   el día ya pasó, se suelta: 'suelta'. Si el navegador no tiene lugar para guardarlo: 'sin-lugar' (se vuelve a intentar).
   Si no hay nada en uso o nada cambió: null. */
function anotarCambioPanel(estado) {
  if (!haySemanaPanel()) return null;
  const u = leerEnUsoPanel();
  if (!u) return null;
  if (estado.tipo !== u.tipo || u.fecha < fechaLocalPanel(new Date(Date.now()))) { soltarEnUsoPanel(); return 'suelta'; }
  const tipo = SEMANA.tipoDeClave(tiposSemanaPanel(), u.tipo);
  if (!tipo) return null;   // la configuración todavía no llegó
  const datos = SEMANA.datosDeEstado(estado, tipo);
  const firma = _sempFirma(datos);
  if (firma === u.firma) return null;
  const guardado = _sempAnotar({
    clave: u.clave, fecha: u.fecha, hora: u.hora, tipo: u.tipo, origen: u.origen, fijaId: u.fijaId, serieId: u.serieId,
    datos, editadoEn: new Date(Date.now()).toISOString()
  });
  if (!guardado) return 'sin-lugar';
  _syncEscribir(CLAVE_SEMANA_EN_USO, Object.assign({}, u, { firma }));
  return 'guardado';
}

/* Tras bajar la semana: si la que está en uso cambió en la web o en la app y aquí no hay nada sin subir, devuelve el
   estado del panel con lo nuevo; si no, null. Solo cambian los datos de la transmisión: la imagen, la esquina y la
   cuenta se quedan. Si ya no está en la semana, o es de otro tipo, la suelta. */
function estadoActualizadoPanel(copia, estado) {
  const u = haySemanaPanel() ? leerEnUsoPanel() : null;
  if (!u || !copia || estado.tipo !== u.tipo) return null;
  const pendiente = leerPendientesSemana().find((p) => p.clave === u.clave);
  if (pendiente && !pendiente.rechazado) return null;
  const hoy = fechaLocalPanel(new Date(Date.now()));
  if (u.fecha < hoy || u.fecha > SEMANA.sumarDias(hoy, DIAS_SEMANA_PANEL)) return null;
  const items = itemsSemanaPanel(copia, hoy);
  const item = items.hoy.concat(items.proximos).find((i) => i.clave === u.clave);
  if (!item || item.tipo !== u.tipo) {
    // Rechazado porque borraron el día (su fija o su serie): ya no hay dónde guardarlo.
    if (pendiente && !item) _sempQuitar(pendiente);
    soltarEnUsoPanel();
    _sempSoltada = true;
    return null;
  }
  if (pendiente) return null;   // rechazado: lo escrito acá se queda
  const tipo = SEMANA.tipoDeClave(tiposSemanaPanel(), item.tipo);
  if (!tipo) return null;
  const nuevo = estadoDeSemanaPanel(item, tipo, estado);
  ['imagen', 'esquina', 'esquinaTexto', 'cuenta'].forEach((k) => { nuevo[k] = estado[k]; });
  const igual = _sempFirma(SEMANA.datosDeEstado(nuevo, tipo)) === u.firma;
  if (!igual || item.hora !== u.hora) ponerEnUsoPanel(item, tipo, nuevo);   // también la hora nueva: si no, el próximo cambio la pisaría
  return igual ? null : nuevo;
}

/* ---------- agregar ---------- */

const RE_HORA_PANEL = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

function _sempUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}

/* Agrega a la semana lo que hay en el panel, ese día y a esa hora («de una sola vez»), y queda en uso.
   Devuelve la transmisión, o null si algo no vale o no se pudo guardar. */
function agregarSemanaPanel(estado, fecha, hora) {
  if (!haySemanaPanel() || !SEMANA.esFecha(fecha) || !RE_HORA_PANEL.test(hora)) return null;
  const tipo = SEMANA.tipoDeClave(tiposSemanaPanel(), estado.tipo);
  if (!tipo) return null;
  const item = {
    clave: SEMANA.claveUnica(_sempUuid()), fecha, hora, tipo: estado.tipo, origen: 'unica', fijaId: null, serieId: null,
    datos: SEMANA.datosDeEstado(estado, tipo), editadoEn: new Date(Date.now()).toISOString(), nueva: true
  };
  if (!_sempAnotar(item)) return null;
  ponerEnUsoPanel(item, tipo, estado);
  return item;
}
