/* Transmisiones de la semana en el panel de la PC (mejora 9): baja la semana que se prepara en la web, guarda una
   copia y arma lo que se ve y lo que «Usar esta» pone en el estado. Solo lee: nada de aquí escribe en la nube.

   Se carga en panel.html después de semana.js (SEMANA) y de guardadas-sync.js. No pinta nada.
   - Si falta semana.js, o en la app (.modo-app, que tiene su propia lista), no hace nada.
   - Se baja al terminar bien cada sincronización de «Misas listas» (opción alSincronizar) y nunca la afecta.
   - La copia se reemplaza solo si llegaron los tres pedidos; se borra al salir de la cuenta. */

const CLAVE_SEMANA = claveDe('semana_v1');   // { bajadaEn, fijas, series, transmisiones }
const _SEMP_MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

let _sempEnCurso = null;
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
  if (salidas !== _sempSalidas || !leerSesionNube() || r.some((x) => !x.ok)) return false;
  return _syncEscribir(CLAVE_SEMANA, {
    bajadaEn: new Date(Date.now()).toISOString(), fijas: r[0].valor, series: r[1].valor, transmisiones: r[2].valor
  });
}

/* Baja la semana y guarda la copia. true si la guardó. Una sola a la vez y nunca rechaza. */
function bajarSemanaPanel(parroquiaId) {
  if (!haySemanaPanel()) return Promise.resolve(false);
  if (_sempEnCurso) return _sempEnCurso;
  _sempEnCurso = _sempBajar(parroquiaId).catch(() => false).then((r) => { _sempEnCurso = null; return r; });
  return _sempEnCurso;
}

/* Los tipos que ofrece la parroquia, con sus campos. */
function tiposSemanaPanel() {
  return SEMANA.tiposDisponibles(SEMANA.tiposParaCampos(TIPOS, ORDEN_TIPOS), PARROQUIA.tipos);
}

/* Las de hoy y las de los seis días siguientes (cruza el domingo), sin las saltadas. */
function itemsSemanaPanel(copia, hoy) {
  if (!copia || !haySemanaPanel()) return { hoy: [], proximos: [] };
  const lunes = SEMANA.lunesDe(hoy);
  const armar = (l) => SEMANA.armarSemana({ lunes: l, fijas: copia.fijas, series: copia.series, transmisiones: copia.transmisiones });
  const hasta = SEMANA.sumarDias(hoy, 6);
  const todas = armar(lunes).concat(armar(SEMANA.sumarDias(lunes, 7))).filter((i) => !i.saltada && i.fecha >= hoy && i.fecha <= hasta);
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
