/*
  La columna de la app nueva (panel.html?modo=app&diseno=2). Se carga solo ahí, después del script del panel, y usa sus
  mismas funciones y nodos: acomoda la página, marca los rótulos que ya salieron y pasa los textos a «tú».
  Si algo falla al empezar, quitarDiseno2() deja el panel de siempre.
*/

/* ---------- los rótulos que ya salieron (puro, con pruebas de unidad) ----------
   Se guardan en pev_<slug>_salidos_v1, fuera del estado: { tipo, ids } en el orden en que salieron. */
function salidosDeTexto(texto, tipo) {
  let g = null;
  try { g = JSON.parse(texto); } catch (e) { return []; }
  if (!g || typeof g !== 'object' || g.tipo !== tipo || !Array.isArray(g.ids)) return [];
  return g.ids.filter((id, i) => typeof id === 'string' && id !== '' && g.ids.indexOf(id) === i);
}
/* El que sale queda de último. */
function sumarSalido(ids, id) { return ids.filter((x) => x !== id).concat(id); }
/* El que sigue a `base` y todavía no salió. null: fin de la lista (nunca vuelve al primero). */
function siguienteSinSalir(lista, base, ids) {
  const i = lista.findIndex((u) => u.id === base);
  return lista.slice(i + 1).find((u) => !ids.includes(u.id)) || null;
}
/* Textos del panel en español neutro de tú. */
const DE_TU = [['revisá', 'revisa'], ['podés', 'puedes'], ['apretá', 'aprieta'], ['dejás', 'dejas'], ['Escribí', 'Escribe'], ['Borrá', 'Borra'],
  ['Pedísela', 'Pídesela'], ['Cambialo', 'Cámbialo'], ['Entrá', 'Entra'], ['Probá', 'Prueba'],
  ['va a quedar acá', 'va a quedar aquí'], ['en esta computadora', 'en este celular'], ['en este navegador', 'en este celular']];
function textoDeTu(t) { return DE_TU.reduce((r, [de, a]) => r.split(de).join(a), String(t)); }

function iniciarDiseno2() {
  const raiz = document.documentElement;
  const CLAVE_SALIDOS = claveDe('salidos_v1');
  const ICONOS = {
    rotulos: '<rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M3 6h12M3 10h8"/>',
    camara: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3"/>',
    datos: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    ocultar: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.3 4M6.3 6.3C3.6 8 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1"/>',
    flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    alerta: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
  };
  const icono = (nombre, lado, trazo) => {
    const c = nuevo('span');
    c.innerHTML = `<svg width="${lado}" height="${lado}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${trazo || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre]}</svg>`;
    return c.firstChild;
  };
  const boton = (clase, id) => { const b = nuevo('button', clase); b.type = 'button'; if (id) b.id = id; return b; };
  const poner = (el, texto) => { if (el.textContent !== texto) el.textContent = texto; };   // lo igual no se vuelve a anunciar

  /* ---------- salidos ---------- */
  let salidos = [];
  let tipoVisto = s.tipo;
  try { salidos = salidosDeTexto(localStorage.getItem(CLAVE_SALIDOS), s.tipo); } catch (e) {}
  function guardarSalidos() { try { localStorage.setItem(CLAVE_SALIDOS, JSON.stringify({ tipo: s.tipo, ids: salidos })); } catch (e) {} }
  function marcarSalido(id) {
    if (salidos[salidos.length - 1] === id) return;
    salidos = sumarSalido(salidos, id);
    guardarSalidos();
  }
  function vaciarSalidos() { salidos = []; ultimoMostrado = null; guardarSalidos(); }

  /* ---------- el momento de la app ----------
     null: una app que no lo dice (todo como siempre). 'antes': antes de iniciar, solo se prepara. 'ensayo': en Preparar,
     los rótulos se prueban en la vista previa y no cuentan como salidos. 'aire': transmitiendo. */
  let modo = null;
  const ensayo = () => modo === 'ensayo';
  const conTexto = (u) => !!String(u.texto.t || '').trim();
  let pendiente = null, pendienteT;   // el rótulo que espera a que la app pase a Cámara
  function olvidarPendiente() { pendiente = null; clearTimeout(pendienteT); }
  function pedirCamara() {
    try { window.ReactNativeWebView.postMessage(JSON.stringify({ tipo: 'escena', escena: 'camara' })); } catch (e) {}
  }
  function irAlCampo(uso) {
    const propioDe = idCampo(uso.id, 't');
    const campo = faltas().some((f) => f.campo === propioDe) || uso.base !== 'lugar' || !tipoDe(s).datos.includes('lugar') ? propioDe : DATOS.lugar.campo;
    abrir('preparar');
    verEleccion(false);   // si estaba eligiendo el tipo, los campos estaban escondidos
    const el = $(campo);
    if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); }
  }
  const alternarDeSiempre = alternar;
  alternar = (id) => tocar(id);   // también los números del teclado
  function tocar(id) {
    const uso = usos().find((u) => u.id === id);
    if (!ensayo() || !uso) { alternarDeSiempre(id); return; }
    if (!conTexto(uso)) { irAlCampo(uso); return; }
    if (!rotulosBloqueados()) { alternarDeSiempre(id); return; }
    olvidarPendiente();
    pendiente = id;
    pendienteT = setTimeout(olvidarPendiente, 3000);
    pedirCamara();
  }

  const siguienteSinEnsayo = () => {
    const lista = usos();
    const previos = salidos.filter((id) => lista.some((u) => u.id === id));
    return siguienteSinSalir(lista, visible() || ultimoMostrado || previos[previos.length - 1], salidos);
  };
  siguienteUso = () => {
    if (!ensayo()) return siguienteSinEnsayo();
    const lista = usos().filter(conTexto);   // en el ensayo da la vuelta y salta los que no tienen texto
    return siguienteSinSalir(lista, visible() || ultimoMostrado, []) || lista[0] || null;
  };
  const ponerEstadoCargadoDeSiempre = ponerEstadoCargado;
  ponerEstadoCargado = (estado, nombre) => { vaciarSalidos(); ponerEstadoCargadoDeSiempre(estado, nombre); };
  /* «Usar» y «Editar» de la app escriben el estado y avisan con un evento propio (semana/usar.ts): es otra transmisión. */
  window.addEventListener('storage', (e) => { if (!e.isTrusted && e.key === CLAVE) { vaciarSalidos(); refrescar(); } });

  /* ---------- la página ---------- */
  const guardados = nuevo('div'); guardados.hidden = true;   // nodos que el panel sigue pintando y aquí no se ven
  document.body.append(guardados);

  const seg = document.querySelector('.pestanas');
  seg.setAttribute('aria-label', 'Qué ver');
  const tabCamara = boton('', 'tab-camara');
  tabCamara.setAttribute('role', 'tab'); tabCamara.dataset.hoja = 'camara'; tabCamara.setAttribute('aria-controls', 'hoja-camara');
  tabCamara.addEventListener('click', () => abrir('camara'));
  const tab = (el, ic, texto) => { el.replaceChildren(icono(ic, 14), document.createTextNode(texto)); return el; };
  seg.replaceChildren(tab($('tab-vivo'), 'rotulos', 'Rótulos'), tab(tabCamara, 'camara', 'Cámara'), tab($('tab-preparar'), 'datos', 'Datos'));
  guardados.append($('tab-guardadas') || nuevo('i'), $('nombre-parroquia'), document.querySelector('.linea1'), $('ahora'));

  // Cámara: título, ocultado automático e interruptores
  const camara = nuevo('section', 'hoja'); camara.id = 'hoja-camara';
  camara.setAttribute('role', 'tabpanel'); camara.setAttribute('aria-labelledby', 'tab-camara');
  const tarjeta = (...nodos) => { const d = nuevo('div', 'seccion'); d.append(...nodos); return d; };
  const vivo = $('hoja-vivo');
  const fila = document.querySelector('.fila-vivo');
  camara.append(
    tarjeta($('titulos-camara-tit'), $('titulos-camara'), $('titulo-form'), $('titulo-aviso')),
    tarjeta($('duracion-tit'), $('duracion')),
    tarjeta(...vivo.querySelectorAll('[data-switch]'))
  );
  vivo.after(camara);

  // Rótulos: aviso de escena, «n de m», grilla y los dos botones fijos
  const nota = nuevo('div', 'nota-escena'); nota.id = 'nota-escena'; nota.hidden = true;
  const irCamara = boton('primario', 'ir-a-camara'); irCamara.textContent = 'Ir a Cámara';
  irCamara.addEventListener('click', pedirCamara);
  nota.append(icono('info', 16), nuevo('span', 'txt', 'Los rótulos se ven solo en «Cámara».'), irCamara);
  const cabeza = nuevo('div', 'rhead');
  const cuenta = nuevo('span', 'q'); cuenta.id = 'rotulos-cuenta';
  const barra = nuevo('span', 'tk'); barra.id = 'rotulos-barra'; barra.setAttribute('aria-hidden', 'true');
  cabeza.append(nuevo('span', 'c', 'Rótulos'), cuenta, barra);
  const grilla = $('rotulos');
  guardados.append(...vivo.querySelectorAll('.seccion'), $('atajos'));
  const anuncio = nuevo('span', 'solo-voz'); anuncio.id = 'anuncio-rotulo'; anuncio.setAttribute('role', 'status');
  vivo.append(nota, cabeza, grilla, fila, anuncio);

  const ocultarSub = $('ocultar-sub'), sigSub = document.querySelector('#siguiente .sub'), sigNom = $('sig-nom');
  $('ocultar').replaceChildren(icono('ocultar', 18), document.createTextNode('Ocultar'), ocultarSub);
  $('ocultar').removeAttribute('title');
  const sigTxt = nuevo('span', 'col'); sigTxt.append(nuevo('span', 'sig-tit', 'Siguiente en la lista'), sigNom);
  $('siguiente').replaceChildren(sigTxt, icono('flecha', 20), sigSub);
  fila.append($('ocultar'), $('siguiente'));
  // En el ensayo, «Siguiente» pasa por tocar(): desde la fila, antes que el oyente del panel.
  fila.addEventListener('click', (e) => {
    if (!ensayo() || !e.target.closest('#siguiente')) return;
    e.stopPropagation();
    const u = siguienteUso();
    if (u) tocar(u.id);
  }, true);
  // Lo de la hoja Cámara se ve solo en Cámara: en el ensayo, tocarlo lleva la vista ahí.
  camara.addEventListener('click', (e) => {
    if (ensayo() && rotulosBloqueados() && e.target.closest('button')) pedirCamara();
  }, true);

  // Datos: la tarjeta «Transmisión de hoy» arriba de todo lo que se edita
  const hoy = nuevo('div', 'seccion hoy');
  const chip = nuevo('span', 'chip'); chip.id = 'chip-faltas';
  const linea = nuevo('div', 'hoy-cab'); linea.append(nuevo('h2', 'cap', 'Transmisión de hoy'), chip);
  const hoyTxt = nuevo('div', 'col');
  const hoySub = nuevo('span', 'hoy-sub'); hoySub.id = 'hoy-sub';
  hoyTxt.append($('tipo-nombre'), hoySub, $('tipo-desc'));
  const hoyFila = nuevo('div', 'hoy-fila'); hoyFila.append(icono('calendario', 18, 1.75), hoyTxt);
  const kv = (k, id) => { const c = nuevo('span', 'kv'); const v = nuevo('span', 'v'); v.id = id; c.append(nuevo('span', 'k', k), v); return c; };
  const cuentas = nuevo('div', 'kvs'); cuentas.append(kv('Rótulos', 'hoy-rotulos'), kv('Avisos', 'hoy-avisos'));
  $('cambiar-tipo').textContent = 'Cambiar el tipo'; $('cambiar-tipo').className = 'secundario';
  hoy.append(linea, hoyFila, cuentas, $('revision'), $('cambiar-tipo'));
  guardados.append(document.querySelector('.tipo-actual'));
  const verRotulos = boton('secundario', 'ver-rotulos');
  verRotulos.append(icono('rotulos', 16), document.createTextNode('Ver los rótulos'));
  verRotulos.addEventListener('click', () => { abrir('vivo'); $('tab-vivo').focus(); });
  $('preparar-datos').prepend(hoy);
  $('preparar-datos').append(verRotulos);

  // Misas listas no tiene pestaña: se entra desde Datos y se vuelve a Datos
  const volver = boton('volver', 'volver-datos');
  volver.append(icono('atras', 18), document.createTextNode('Volver a los datos'));
  volver.addEventListener('click', () => { abrir('preparar'); ($('ver-todas').hidden ? $('guardar-esta') : $('ver-todas')).focus(); });
  $('hoja-guardadas').prepend(volver);

  /* ---------- hojas ---------- */
  HOJAS.push('camara');
  const abrirDeSiempre = abrir;
  abrir = (h) => {
    const enDatos = h !== 'vivo' && h !== 'camara';
    abrirDeSiempre(h);
    if (!enDatos) raiz.classList.remove('preparando');
    $('tab-preparar').setAttribute('aria-selected', String(enDatos));   // Misas listas es parte de Datos
    raiz.dataset.vista = enDatos ? 'datos' : h;
  };
  /* Fuera del aire solo se prepara: sin el selector de arriba. */
  window.irAPrepararApp = () => { raiz.classList.toggle('preparando', !ensayo()); abrir('preparar'); };
  window.fijarModoApp = (m) => {
    if (!['antes', 'ensayo', 'aire'].includes(m) || m === modo) return;
    if (ensayo()) {   // lo que se estaba probando no queda puesto ni cuenta
      olvidarPendiente();
      if (s.rotulo !== 'ninguno') ocultar();
      ultimoMostrado = null;
    }
    modo = m;
    raiz.classList.toggle('ensayo', m === 'ensayo');
    raiz.classList.toggle('modo-antes', m === 'antes');
    if (m === 'ensayo') { ultimoMostrado = null; raiz.classList.remove('preparando'); }
    if (m === 'antes') {
      if (raiz.dataset.vista === 'datos') raiz.classList.add('preparando');   // sin sacar a nadie de Misas listas
      else window.irAPrepararApp();
    }
    refrescar();
  };
  const fijarEscenaDeSiempre = window.fijarEscenaApp;
  window.fijarEscenaApp = (escena) => {
    fijarEscenaDeSiempre(escena);
    if (escena !== 'camara' || pendiente === null) return;
    const id = pendiente;
    olvidarPendiente();
    if (ensayo()) mostrar(id);
  };
  /* En el ensayo los rótulos se pueden tocar desde cualquier escena: tocarlos pasa a Cámara. */
  const aplicarEscenaDeSiempre = aplicarEscenaApp;
  aplicarEscenaApp = () => {
    aplicarEscenaDeSiempre();
    if (!ensayo() || !rotulosBloqueados()) return;
    grilla.querySelectorAll('[data-rotulo]').forEach((b) => { b.disabled = false; b.removeAttribute('aria-disabled'); });
    $('siguiente').disabled = !siguienteUso();
    $('siguiente').removeAttribute('aria-disabled');
  };
  window.iniciarTransmisionApp = () => { window.fijarModoApp('aire'); vaciarSalidos(); abrir('vivo'); refrescar(); };
  window.fijarTemaApp = (tema) => { if (tema === 'oscuro' || tema === 'claro') raiz.dataset.tema = tema; };

  /* ---------- pintar ---------- */
  armarBotones = () => {
    botonesDe = s.tipo;
    grilla.textContent = '';
    raiz.classList.toggle('muchos-rotulos', usos().length > 6);
    usos().forEach((uso, i) => {
      const b = boton('rot'); b.dataset.rotulo = uso.id;
      if (i < 9) b.setAttribute('aria-keyshortcuts', String(i + 1));
      const tx = nuevo('span', 'tx'), l2 = nuevo('span', 'l2');
      l2.append(nuevo('span', 'd prev'), nuevo('span', 'tg est'));
      tx.append(nuevo('span', 'n nom', uso.nombre), l2);
      b.append(nuevo('span', 'ck'), tx);
      b.addEventListener('click', () => tocar(uso.id));
      grilla.append(b);
    });
  };

  const marcaAlAire = () => {
    const quedan = s.rotuloHasta ? Math.max(0, Math.ceil((s.rotuloHasta - Date.now()) / 1000)) : 0;
    return (ensayo() ? 'EN LA VISTA' : 'AL AIRE') + (quedan ? ' · ' + quedan + ' s' : '');
  };
  let alAireAntes = null, siguienteVisto = null;
  function pintarRotulos() {
    const prueba = ensayo();
    const fuera = rotulosBloqueados() && !prueba;
    const lista = usos();
    const v = visible();
    const sig = siguienteUso();
    const marcas = [];
    lista.forEach((uso) => {
      const b = grilla.querySelector(`[data-rotulo="${uso.id}"]`);
      if (!b) return;
      const texto = String(uso.texto.t || '').trim();
      const alAire = v === uso.id, salio = !prueba && salidos.includes(uso.id), sigue = !fuera && !!sig && sig.id === uso.id;
      const c = alAire ? 'air' : salio ? 'done' : texto ? (sigue ? 'next' : '') : 'miss';
      marcas.push(c);
      const clase = ('rot ' + c + (fuera ? ' off' : '')).trim();
      if (b.className !== clase) {
        b.className = clase;
        b.querySelector('.ck').replaceChildren(...(c === 'done' ? [icono('check', 14, 3)] : c === 'miss' ? [icono('alerta', 16)] : []));
      }
      if (!texto) poner(b.querySelector('.prev'), 'Falta ' + (FALTA[uso.base] || 'el texto'));
      poner(b.querySelector('.est'), alAire ? marcaAlAire() : sigue ? 'SIGUE' : '');
      // Sin los segundos: TalkBack no repite el nombre cada segundo.
      const estados = [alAire ? (prueba ? 'en la vista' : 'al aire') : salio ? 'ya salió' : '', sigue ? 'sigue' : '', texto ? '' : 'falta el texto'].filter(Boolean);
      const nombre = [uso.nombre].concat(estados).join(', ') + (texto ? '. ' + texto : '');
      if (b.getAttribute('aria-label') !== nombre) b.setAttribute('aria-label', nombre);
    });
    poner(cuenta, prueba ? 'Ensayo: no sale al aire' : lista.filter((u) => salidos.includes(u.id)).length + ' de ' + lista.length);
    if (barra.dataset.marcas !== marcas.join('|')) {
      barra.dataset.marcas = marcas.join('|');
      barra.replaceChildren(...marcas.map((c) => nuevo('i', c)));
    }
    poner(sigNom, sig ? sig.nombre : lista.length ? 'Fin de la lista' : 'Sin rótulos');
    nota.hidden = !fuera;

    const id = v || null;
    if (id !== alAireAntes) {
      const uso = lista.find((u) => u.id === (id || alAireAntes));
      alAireAntes = id;
      const donde = prueba ? 'en la vista' : 'al aire';
      if (uso) anuncio.textContent = uso.nombre + (id ? ' ' + donde : ' ya no está ' + donde);
    }
    const idSig = sig ? sig.id : null;
    if (idSig !== siguienteVisto) {   // con más de 6 rótulos, el que sigue queda siempre a la vista
      siguienteVisto = idSig;
      const b = idSig && grilla.querySelector(`[data-rotulo="${idSig}"]`);
      if (b) {
        const arriba = b.offsetTop - grilla.offsetTop;
        if (arriba + b.offsetHeight > grilla.scrollTop + grilla.clientHeight) grilla.scrollTop = arriba + b.offsetHeight - grilla.clientHeight;
        else if (arriba < grilla.scrollTop) grilla.scrollTop = arriba;
      }
    }
  }
  const pintarCuentaAtrasDeSiempre = pintarCuentaAtras;
  pintarCuentaAtras = () => {   // corre al cambiar el segundo
    pintarCuentaAtrasDeSiempre();
    const est = visible() && grilla.querySelector(`[data-rotulo="${visible()}"] .est`);
    if (est) poner(est, marcaAlAire());
  };

  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  function pintarHoy() {
    const tipo = tipoDe(s), f = fechaTransmision(), lista = usos();
    const titulo = (s.barraTexto || '').trim();
    poner($('tipo-nombre'), tipo.nombrePanel || tipo.nombre);
    poner($('tipo-desc'), rellenar(tipo.descripcion || '', {}));
    poner(hoySub, DIAS[f.getDay()] + ' ' + f.getDate() + ' de ' + _MESES[f.getMonth()].toLowerCase() + (titulo ? ' · ' + titulo : ''));
    poner($('hoy-rotulos'), lista.filter((u) => u.opcional || String(u.texto.t || '').trim()).length + ' de ' + lista.length + ' listos');
    poner($('hoy-avisos'), String(s.avisos.filter((a) => (a.a || '').trim()).length));
  }
  const refrescarFaltasDeSiempre = refrescarFaltas;
  refrescarFaltas = () => {
    refrescarFaltasDeSiempre();
    const n = faltas().length;
    const texto = n ? (n === 1 ? 'Falta 1 dato' : 'Faltan ' + n + ' datos') : 'Todo listo';
    poner(chip, texto);
    chip.className = 'chip ' + (n ? 'chip-warn' : 'chip-ok');
    poner($('revision').querySelector('.tit'), texto);
    $('revision').querySelectorAll('a').forEach((a) => {
      if (a.querySelector('svg')) return;
      a.replaceChildren(icono('alerta', 16), nuevo('span', '', a.textContent.replace(/^• /, '')), icono('chev', 16));
    });
  };

  const refrescarDeSiempre = refrescar;
  refrescar = () => {
    if (s.tipo !== tipoVisto) { tipoVisto = s.tipo; vaciarSalidos(); }
    const v = visible();
    if (v && !ensayo() && !rotulosBloqueados() && usos().some((u) => u.id === v)) marcarSalido(v);   // salió, sea cual sea el camino
    refrescarDeSiempre();
    pintarRotulos();
    pintarHoy();
  };

  /* ---------- textos de tú ---------- */
  function pasarADeTu(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) continue;
      const t = textoDeTu(n.nodeValue);
      if (t !== n.nodeValue) n.nodeValue = t;
    }
  }
  const avisoGuardadasDeSiempre = avisoGuardadas;
  avisoGuardadas = (texto, error) => avisoGuardadasDeSiempre(textoDeTu(texto), error);
  const textoRechazadasDeSiempre = textoRechazadas;
  textoRechazadas = (n) => textoDeTu(textoRechazadasDeSiempre(n));
  const pintarGuardadasDeSiempre = pintarGuardadas;
  pintarGuardadas = () => { pintarGuardadasDeSiempre(); pasarADeTu($('lista-guardadas')); };
  $('titulo-form').addEventListener('submit', () => pasarADeTu($('titulo-aviso')));   // después del oyente del panel

  /* ---------- arranque ---------- */
  window.irAPrepararApp();
  armarBotones();
  firmaFaltas = null;   // rehace las filas de lo que falta
  refrescar();
  refrescarLineaSync();
  pasarADeTu(document.body);
  raiz.classList.add('d2-listo');
}

if (document.documentElement && document.documentElement.classList.contains('diseno-2')) {
  try {
    // Sin la hoja de estilos no se toca nada: se queda el panel de siempre.
    if (!getComputedStyle(document.documentElement).getPropertyValue('--d2').trim()) window.quitarDiseno2();
    else iniciarDiseno2();
  } catch (e) {
    console.error(e);
    window.quitarDiseno2();
  }
}
