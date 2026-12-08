import type { Medida } from '../registro/registro';
import { ESTADO_INICIAL, reducir, type EstadoTransmision, type Evento } from '../estado/transmision';
import { alMedida, alMicrofono, alPaso, alYoutubeReporte, alPanel, alReloj, bytesUtf8, cerrar, empezar, motivoDe } from './anotador';
import type { PanelVisto } from './panel';
import type { EnCurso, Motivo, Suceso } from './tipos';

const h = (hhmmss: string) => new Date(`2026-11-29T${hhmmss}Z`);
const iso = (hhmmss: string) => h(hhmmss).toISOString();

const PANEL: PanelVisto = {
  tipo: 'dominical', tipoNombre: 'Misa dominical', rotulo: null, rotuloNombre: null, rotuloHasta: 0, titulo: null, totalRotulos: 6,
};

const MEDIDA: Medida = {
  hora: h('10:00:00'), termico: null, temperatura: null, bateria: null, cargando: null, fpsCapa: null, fpsVideo: null, memoriaMb: null,
  conexion: null, mbps: null, escena: null, kbpsPedido: null, videoEnviados: null, videoDescartados: null, cola: null, kbpsCodificador: null,
};

/** Lleva el estado y el anotador juntos, como la tienda. */
function transmision(opciones: { panel?: PanelVisto | null; respaldo?: boolean } = {}) {
  let estado: EstadoTransmision = reducir(reducir(ESTADO_INICIAL, { tipo: 'iniciar' }), { tipo: 'conectado' });
  let motivo: Motivo | null = null;
  let c: EnCurso = empezar({
    id: 'r1', parroquiaId: 'p1', usuarioId: 'u1', transmitio: 'Ana',
    panel: opciones.panel === undefined ? PANEL : opciones.panel, respaldo: opciones.respaldo ?? false, ahora: h('10:00:00'),
  });
  return {
    ev(ev: Evento, hora: string) {
      const antes = estado;
      estado = reducir(antes, ev);
      motivo = motivoDe(antes, ev, estado, motivo);
      c = alPaso(c, antes, ev, estado, h(hora));
    },
    panel(p: Partial<PanelVisto>, hora: string) {
      c = alPanel(c, { ...PANEL, ...p }, h(hora));
    },
    reloj(hora: string) {
      c = alReloj(c, h(hora));
    },
    medida(m: Partial<Medida>, hora: string) {
      c = alMedida(c, { ...MEDIDA, ...m }, h(hora));
    },
    mic(si: boolean, hora: string) {
      c = alMicrofono(c, si, h(hora));
    },
    curso: () => c,
    motivo: () => motivo,
    fin(hora: string, m: Motivo = motivo ?? 'ahora') {
      return cerrar(c, m, h(hora));
    },
  };
}

const camara = { tipo: 'escena', escena: 'camara' } as const;
const del = (r: { sucesos: Suceso[] }, tipo: string) => r.sucesos.filter((s) => s.tipo === tipo);

describe('empezar y terminar', () => {
  it('deja empezo primero, termino al final y los datos del comienzo', () => {
    const r = transmision().fin('11:12:40');
    expect(r).toMatchObject({
      id: 'r1', parroquiaId: 'p1', usuarioId: 'u1', transmitio: 'Ana', tipo: 'dominical', tipoNombre: 'Misa dominical',
      empezo: iso('10:00:00'), termino: iso('11:12:40'), completo: true,
    });
    expect(r.resumen.duracionSeg).toBe(4360);
    expect(r.sucesos[0]).toEqual({ t: iso('10:00:00'), tipo: 'empezo' });
    expect(r.sucesos.at(-1)).toEqual({ t: iso('11:12:40'), tipo: 'termino', texto: 'terminar ahora' });
  });

  it('con la clave de respaldo lo anota después de empezar', () => {
    expect(transmision({ respaldo: true }).fin('10:10:00').sucesos.slice(0, 2)).toEqual([
      { t: iso('10:00:00'), tipo: 'empezo' },
      { t: iso('10:00:00'), tipo: 'facebook', texto: 'Se usó la clave de respaldo' },
    ]);
  });

  it('la app se cerró: incompleto', () => {
    const r = transmision().fin('10:10:00', 'cerrada');
    expect(r.completo).toBe(false);
    expect(r.resumen.motivo).toBe('cerrada');
    expect(r.sucesos.at(-1)!.texto).toBe('la app se cerró');
  });

  it('los tics no cambian nada y la duración sale de la hora', () => {
    const t = transmision();
    const antes = t.curso();
    t.ev({ tipo: 'tic' }, '10:00:01');
    t.reloj('10:00:02');
    expect(t.curso()).toBe(antes);
    expect(t.fin('10:10:00').resumen.duracionSeg).toBe(600);
  });

  it('el reloj que salta hacia atrás o más de 24 h no deja un reporte imposible', () => {
    expect(transmision().fin('09:00:00')).toMatchObject({ termino: iso('10:00:00') });
    const r = cerrar(transmision().curso(), 'ahora', new Date('2026-12-05T00:00:00Z'));
    expect(r.termino).toBe('2026-11-30T10:00:00.000Z');
  });

  it('sin panel al empezar toma el primero que llega, sin anotar un cambio', () => {
    const t = transmision({ panel: null });
    expect(t.fin('10:01:00')).toMatchObject({ tipo: 'otra', tipoNombre: 'Transmisión', resumen: { rotulos: { total: null } } });
    t.panel({ titulo: 'Coro' }, '10:00:01');
    const r = t.fin('10:01:00');
    expect(r).toMatchObject({ tipo: 'dominical', tipoNombre: 'Misa dominical' });
    expect(r.resumen.rotulos.total).toBe(6);
    expect(r.sucesos.map((s) => s.tipo)).toEqual(['empezo', 'termino']);
  });

  it('el nombre vacío va sin nombre y el larguísimo se recorta a 80', () => {
    const base = { id: 'r', parroquiaId: 'p', usuarioId: 'u', panel: PANEL, respaldo: false, ahora: h('10:00:00') };
    expect(empezar({ ...base, transmitio: '  ' }).transmitio).toBeNull();
    expect(empezar({ ...base, transmitio: 'x'.repeat(99) }).transmitio).toHaveLength(80);
  });
});

describe('escenas', () => {
  it.each([
    ['camara', 'Cámara'], ['portada', 'Portada'], ['avisos', 'Avisos'], ['comunion', 'Comunión'],
    ['horarios', 'Horarios'], ['gracias', 'Gracias'], ['produccion', 'Producción'],
  ] as const)('%s se anota como «%s»', (escena, nombre) => {
    const t = transmision();
    t.ev({ tipo: 'escena', escena }, '10:01:00');
    expect(del(t.fin('10:02:00'), 'escena')).toEqual([{ t: iso('10:01:00'), tipo: 'escena', texto: nombre }]);
  });

  it('volver a Inicio también; la despedida anota Gracias', () => {
    const t = transmision();
    t.ev(camara, '10:01:00');
    t.ev({ tipo: 'escena', escena: 'inicio' }, '10:02:00');
    t.ev({ tipo: 'terminar_con_gracias' }, '10:03:00');
    expect(del(t.fin('10:04:00'), 'escena').map((s) => s.texto)).toEqual(['Cámara', 'Inicio', 'Gracias']);
  });

  it('un corte definitivo no anota la vuelta a Inicio', () => {
    const t = transmision();
    t.ev(camara, '10:01:00');
    t.ev({ tipo: 'cortado', mensaje: 'x', motivo: 'agotado' }, '10:02:00');
    expect(del(t.fin('10:02:00'), 'escena')).toHaveLength(1);
  });
});

describe('rótulos', () => {
  const lectura = { rotulo: 'lectura1', rotuloNombre: 'Primera lectura' };

  function enCamara() {
    const t = transmision();
    t.ev(camara, '09:59:59');
    return t;
  }

  it('manual: sale y se quita', () => {
    const t = enCamara();
    t.panel(lectura, '10:00:00');
    t.panel({}, '10:00:12');
    const r = t.fin('10:01:00');
    expect(del(r, 'rotulo')).toEqual([{ t: iso('10:00:00'), tipo: 'rotulo', texto: 'Primera lectura', seg: 12 }]);
    expect(r.resumen.rotulos).toEqual({ salieron: 1, total: 6 });
  });

  it.each(['10:00:08', '10:00:38'])('con tiempo: lo cierra el reloj (%s) con 8 segundos', (hora) => {
    const t = enCamara();
    t.panel({ ...lectura, rotuloHasta: h('10:00:08').getTime() }, '10:00:00');
    t.reloj('10:00:05');
    expect(t.curso().rotulo).not.toBeNull();
    t.reloj(hora);
    expect(t.curso().rotulo).toBeNull();
    expect(del(t.fin('10:01:00'), 'rotulo')).toEqual([{ t: iso('10:00:00'), tipo: 'rotulo', texto: 'Primera lectura', seg: 8 }]);
  });

  it('el vencido que vuelve a llegar en otro estado no cuenta de nuevo', () => {
    const t = enCamara();
    const vencido = { ...lectura, rotuloHasta: h('10:00:08').getTime() };
    t.panel(vencido, '10:00:00');
    t.panel({ ...vencido, titulo: 'Coro' }, '10:00:30');
    expect(del(t.fin('10:01:00'), 'rotulo')).toHaveLength(1);
  });

  it('cambiar de rótulo cierra uno y abre otro', () => {
    const t = enCamara();
    t.panel(lectura, '10:00:00');
    t.panel({ rotulo: 'salmo', rotuloNombre: 'Salmo' }, '10:00:10');
    t.panel({}, '10:00:15');
    const r = t.fin('10:01:00');
    expect(del(r, 'rotulo')).toEqual([
      { t: iso('10:00:00'), tipo: 'rotulo', texto: 'Primera lectura', seg: 10 },
      { t: iso('10:00:10'), tipo: 'rotulo', texto: 'Salmo', seg: 5 },
    ]);
    expect(r.resumen.rotulos.salieron).toBe(2);
  });

  it('el mismo dos veces: dos sucesos, uno distinto', () => {
    const t = enCamara();
    t.panel(lectura, '10:00:00');
    t.panel({}, '10:00:05');
    t.panel(lectura, '10:00:20');
    t.panel({}, '10:00:25');
    const r = t.fin('10:01:00');
    expect(del(r, 'rotulo')).toHaveLength(2);
    expect(r.resumen.rotulos.salieron).toBe(1);
  });

  it('salir de Cámara lo cierra; volver no lo da por visto hasta que el panel mande estado', () => {
    const t = enCamara();
    t.panel(lectura, '10:00:00');
    t.ev({ tipo: 'escena', escena: 'portada' }, '10:00:07');
    t.ev(camara, '10:00:20');
    expect(t.curso().rotulo).toBeNull();
    t.panel(lectura, '10:00:21');
    t.panel({}, '10:00:25');
    expect(del(t.fin('10:01:00'), 'rotulo')).toEqual([
      { t: iso('10:00:00'), tipo: 'rotulo', texto: 'Primera lectura', seg: 7 },
      { t: iso('10:00:21'), tipo: 'rotulo', texto: 'Primera lectura', seg: 4 },
    ]);
  });

  it('fuera de Cámara no se ve; si llegó antes de pasar a Cámara, sale al pasar', () => {
    const t = transmision();
    t.panel(lectura, '10:00:00');
    t.ev(camara, '10:00:03');
    t.panel({}, '10:00:05');
    expect(del(t.fin('10:01:00'), 'rotulo')).toEqual([{ t: iso('10:00:03'), tipo: 'rotulo', texto: 'Primera lectura', seg: 2 }]);
  });

  it('vencido al empezar no cuenta', () => {
    const t = transmision({ panel: { ...PANEL, ...lectura, rotuloHasta: h('09:00:00').getTime() } });
    t.ev(camara, '10:00:03');
    expect(del(t.fin('10:01:00'), 'rotulo')).toEqual([]);
  });

  it('abierto al terminar se cierra ahí; con tiempo, en su hora', () => {
    const t = enCamara();
    t.panel(lectura, '10:00:00');
    expect(del(t.fin('10:00:30'), 'rotulo')).toEqual([{ t: iso('10:00:00'), tipo: 'rotulo', texto: 'Primera lectura', seg: 30 }]);
    const u = enCamara();
    u.panel({ ...lectura, rotuloHasta: h('10:00:08').getTime() }, '10:00:00');
    expect(del(u.fin('10:00:30'), 'rotulo')).toEqual([{ t: iso('10:00:00'), tipo: 'rotulo', texto: 'Primera lectura', seg: 8 }]);
  });

  it('sin nombre conocido dice «Rótulo»', () => {
    const t = enCamara();
    t.panel({ rotulo: 'x9', rotuloNombre: null }, '10:00:00');
    t.panel({}, '10:00:02');
    expect(del(t.fin('10:01:00'), 'rotulo')).toEqual([{ t: iso('10:00:00'), tipo: 'rotulo', texto: 'Rótulo', seg: 2 }]);
  });
});

describe('título y tipo', () => {
  it('el título nuevo se anota; vacío es «El de siempre»; el del comienzo no', () => {
    const t = transmision({ panel: { ...PANEL, titulo: 'Coro' } });
    t.panel({ titulo: 'Coro' }, '10:00:10');
    t.panel({ titulo: 'x'.repeat(60) }, '10:01:00');
    t.panel({ titulo: null }, '10:02:00');
    expect(del(t.fin('10:05:00'), 'titulo')).toEqual([
      { t: iso('10:01:00'), tipo: 'titulo', texto: 'x'.repeat(40) },
      { t: iso('10:02:00'), tipo: 'titulo', texto: 'El de siempre' },
    ]);
  });

  it('cambiar de tipo se anota con su nombre; el título y el total quedan del comienzo', () => {
    const t = transmision();
    t.panel({ tipo: 'rosario', tipoNombre: 'Santo Rosario', totalRotulos: 2 }, '10:01:00');
    const r = t.fin('10:05:00');
    expect(del(r, 'transmision')).toEqual([{ t: iso('10:01:00'), tipo: 'transmision', texto: 'Santo Rosario' }]);
    expect(r).toMatchObject({ tipo: 'dominical', resumen: { rotulos: { total: 6 } } });
  });
});

describe('cortes y motivos', () => {
  it('un corte que vuelve lleva sus segundos', () => {
    const t = transmision();
    t.ev({ tipo: 'reconectando' }, '10:31:00');
    t.ev({ tipo: 'conectado' }, '10:31:07');
    const r = t.fin('11:00:00');
    expect(del(r, 'corte')).toEqual([{ t: iso('10:31:00'), tipo: 'corte', seg: 7 }]);
    expect(r.resumen.cortes).toEqual({ cuantos: 1, segundos: 7 });
    expect(del(r, 'empezo')).toHaveLength(1);
  });

  it('el que no vuelve va sin segundos y cuenta', () => {
    const t = transmision();
    t.ev({ tipo: 'reconectando' }, '10:31:00');
    t.ev({ tipo: 'cortado', mensaje: 'x', motivo: 'agotado' }, '10:33:00');
    const r = t.fin('10:33:00');
    expect(del(r, 'corte')).toEqual([{ t: iso('10:31:00'), tipo: 'corte' }]);
    expect(r.resumen.cortes).toEqual({ cuantos: 1, segundos: 0 });
    expect(r.resumen.motivo).toBe('conexion');
    expect(r.sucesos.at(-1)!.texto).toBe('se perdió la conexión');
  });

  it('terminar, seguir y la señal todavía caída: es el mismo corte', () => {
    const t = transmision();
    t.ev({ tipo: 'reconectando' }, '10:31:00');
    t.ev({ tipo: 'terminar_con_gracias' }, '10:31:05');
    t.ev({ tipo: 'seguir' }, '10:31:09');
    t.ev({ tipo: 'reconectando' }, '10:31:09');
    t.ev({ tipo: 'conectado' }, '10:31:20');
    const r = t.fin('11:00:00');
    expect(r.resumen.cortes).toEqual({ cuantos: 1, segundos: 20 });
    expect(del(r, 'corte')).toEqual([{ t: iso('10:31:00'), tipo: 'corte', seg: 20 }]);
  });

  it('terminar, seguir y la señal ya había vuelto: el corte se cierra con el tic siguiente', () => {
    const t = transmision();
    t.ev({ tipo: 'reconectando' }, '10:31:00');
    t.ev({ tipo: 'terminar_con_gracias' }, '10:31:05');
    t.ev({ tipo: 'seguir' }, '10:31:09');
    t.ev({ tipo: 'tic' }, '10:31:10');
    expect(t.fin('11:00:00').resumen.cortes).toEqual({ cuantos: 1, segundos: 10 });
  });

  const gracias: Evento[] = [{ tipo: 'terminar_con_gracias' }];
  const casos: Array<[string, Evento[], Motivo | null]> = [
    ['despedida', [...gracias, { tipo: 'terminado' }], 'despedida'],
    ['seguir la borra', [...gracias, { tipo: 'seguir' }], null],
    ['terminar ahora', [{ tipo: 'terminar_ahora' }, { tipo: 'terminado' }], 'ahora'],
    ['terminar ahora en la cuenta', [...gracias, { tipo: 'terminar_ahora' }], 'ahora'],
    ['cortado en la cuenta', [...gracias, { tipo: 'cortado', mensaje: 'x', motivo: 'agotado' }, { tipo: 'terminado' }], 'despedida'],
    ['agotado', [{ tipo: 'cortado', mensaje: 'x', motivo: 'agotado' }], 'conexion'],
    ['clave', [{ tipo: 'cortado', mensaje: 'x', motivo: 'clave' }], 'corte'],
    ['servidor', [{ tipo: 'cortado', mensaje: 'x', motivo: 'servidor' }], 'corte'],
    ['preparar', [{ tipo: 'cortado', mensaje: 'x', motivo: 'preparar' }], 'corte'],
    ['null', [{ tipo: 'cortado', mensaje: 'x', motivo: null }], 'corte'],
    ['sin motivo', [{ tipo: 'cortado', mensaje: 'x' }], 'corte'],
  ];
  it.each(casos)('motivo: %s', (_n, eventos, esperado) => {
    const t = transmision();
    for (const e of eventos) t.ev(e, '10:10:00');
    expect(t.motivo()).toBe(esperado);
  });
});

describe('medidas y micrófono', () => {
  it('el calor se anota al llegar a 2 y si sube más; bajar no', () => {
    const t = transmision();
    [0, 1, 2, 2, 1, 2, 3, 2].forEach((termico, i) => t.medida({ termico }, `10:0${i}:00`));
    expect(del(t.fin('10:20:00'), 'calor')).toEqual([
      { t: iso('10:02:00'), tipo: 'calor', texto: 'El celular se calentó' },
      { t: iso('10:06:00'), tipo: 'calor', texto: 'El celular se calentó mucho' },
    ]);
  });

  it('la batería baja se anota una sola vez y solo sin cargar', () => {
    const t = transmision();
    t.medida({ bateria: 0.19, cargando: true }, '10:01:00');
    t.medida({ bateria: 0.2, cargando: false }, '10:02:00');
    t.medida({ bateria: 0.19, cargando: false }, '10:03:00');
    t.medida({ bateria: 0.18, cargando: false }, '10:04:00');
    expect(del(t.fin('10:20:00'), 'bateria')).toEqual([{ t: iso('10:03:00'), tipo: 'bateria', texto: '19 %' }]);
  });

  it('resumen: batería, temperatura y Mbps sin lo que no se sabe', () => {
    const t = transmision();
    t.medida({}, '10:00:00');
    t.medida({ bateria: 0.92, cargando: false, temperatura: 35.2, mbps: 2 }, '10:00:30');
    t.medida({ bateria: 0.8, cargando: false, temperatura: 41.5 }, '10:01:00');
    t.medida({ bateria: 0.681, cargando: null, temperatura: 39, mbps: 1 }, '10:01:30');
    expect(t.fin('10:20:00').resumen).toMatchObject({
      bateria: { inicio: 92, fin: 68, cargo: false }, tempMax: 41.5, mbps: { promedio: 1.5, minimo: 1 },
    });
  });

  it('sin muestras todo va en null; si cargó un rato, cargo es true', () => {
    expect(transmision().fin('10:20:00').resumen).toMatchObject({
      bateria: { inicio: null, fin: null, cargo: null }, tempMax: null, mbps: { promedio: null, minimo: null },
    });
    const t = transmision();
    t.medida({ cargando: true }, '10:01:00');
    t.medida({ cargando: false }, '10:02:00');
    expect(t.fin('10:20:00').resumen.bateria.cargo).toBe(true);
  });

  it('números imposibles no entran', () => {
    const t = transmision();
    t.medida({ bateria: Number.NaN, temperatura: Number.POSITIVE_INFINITY, mbps: Number.NaN, termico: Number.NaN }, '10:01:00');
    expect(t.fin('10:20:00').resumen).toMatchObject({ bateria: { inicio: null }, tempMax: null, mbps: { promedio: null } });
  });

  it('micrófono: silenciar y abrir; repetir no anota', () => {
    const t = transmision();
    t.mic(false, '10:01:00');
    t.mic(true, '10:02:00');
    t.mic(true, '10:02:30');
    t.mic(false, '10:03:00');
    expect(del(t.fin('10:20:00'), 'microfono')).toEqual([
      { t: iso('10:02:00'), tipo: 'microfono', texto: 'Se silenció' },
      { t: iso('10:03:00'), tipo: 'microfono', texto: 'Se volvió a abrir' },
    ]);
  });
});

describe('tope', () => {
  it('300 sucesos y termino', () => {
    const t = transmision();
    for (let i = 0; i < 400; i++) t.panel({ titulo: 't' + i }, '10:01:00');
    const r = t.fin('10:20:00');
    expect(r.sucesos).toHaveLength(301);
    expect(r.sucesos.at(-1)!.tipo).toBe('termino');
    expect(r.resumen.recortado).toBe(true);
  });

  it('48 KB medidos en bytes; el resumen sigue contando', () => {
    const t = transmision();
    for (let i = 0; i < 299; i++) t.panel({ titulo: String(i).padStart(3, '0') + '€'.repeat(37) }, '10:01:00');
    t.ev({ tipo: 'reconectando' }, '10:02:00');
    t.ev({ tipo: 'conectado' }, '10:02:05');
    const r = t.fin('10:20:00');
    expect(r.resumen).toMatchObject({ recortado: true, cortes: { cuantos: 1, segundos: 5 } });
    expect(bytesUtf8(JSON.stringify(r.sucesos))).toBeLessThanOrEqual(48 * 1024 + 100);
    expect(r.sucesos.length).toBeLessThan(300);
  });

  it('bytesUtf8 cuenta como UTF-8', () => {
    for (const s of ['abc', 'ñandú', '€', '🙏 a', '']) expect(bytesUtf8(s)).toBe(Buffer.byteLength(s));
  });

  it('un emoji partido por el recorte no deja media letra', () => {
    const t = transmision();
    t.panel({ titulo: 'x'.repeat(39) + '🙏' }, '10:01:00');
    expect(del(t.fin('10:20:00'), 'titulo')[0].texto).toBe('x'.repeat(39));
  });

  it('los sucesos salen ordenados por hora', () => {
    const t = transmision();
    t.ev(camara, '10:00:01');
    t.panel({ rotulo: 'salmo', rotuloNombre: 'Salmo' }, '10:00:02');
    t.panel({ rotulo: 'salmo', rotuloNombre: 'Salmo', titulo: 'Coro' }, '10:00:05');
    t.panel({ titulo: 'Coro' }, '10:00:09');
    expect(t.fin('10:20:00').sucesos.map((s) => s.tipo)).toEqual(['empezo', 'escena', 'rotulo', 'titulo', 'termino']);
  });
});

describe('YouTube (Tarea 7)', () => {
  const base = () => empezar({ id: 'r1', parroquiaId: 'p1', usuarioId: 'u1', transmitio: 'Ana', panel: PANEL, respaldo: false, ahora: h('10:00:00') });

  it('cada estado agrega un suceso youtube con su texto', () => {
    let c = base();
    c = alYoutubeReporte(c, 'conectado', h('10:00:05'));
    c = alYoutubeReporte(c, 'reconectando', h('10:01:00'));
    c = alYoutubeReporte(c, 'rechazo', h('10:02:00'));
    c = alYoutubeReporte(c, 'perdido', h('10:03:00'));
    expect(del(c, 'youtube')).toEqual([
      { t: iso('10:00:05'), tipo: 'youtube', texto: 'En vivo' },
      { t: iso('10:01:00'), tipo: 'youtube', texto: 'Reconectando' },
      { t: iso('10:02:00'), tipo: 'youtube', texto: 'Rechazó la clave' },
      { t: iso('10:03:00'), tipo: 'youtube', texto: 'Se perdió' },
    ]);
    expect(c.ultimaHora).toBe(iso('10:03:00'));
  });

  it('dos iguales seguidos no se repiten', () => {
    const c1 = alYoutubeReporte(base(), 'conectado', h('10:00:05'));
    const c2 = alYoutubeReporte(c1, 'conectado', h('10:00:06'));
    expect(c2).toBe(c1);
    // Con otro suceso de por medio tampoco: cuenta el último de YouTube.
    const c3 = alMicrofono(c2, true, h('10:00:07'));
    expect(alYoutubeReporte(c3, 'conectado', h('10:00:08'))).toBe(c3);
    const c4 = alYoutubeReporte(c3, 'reconectando', h('10:00:09'));
    const c5 = alYoutubeReporte(c4, 'conectado', h('10:00:10'));
    expect(del(c5, 'youtube').map((s) => s.texto)).toEqual(['En vivo', 'Reconectando', 'En vivo']);
  });

  it('el reporte cerrado lleva los sucesos de YouTube', () => {
    const c = alYoutubeReporte(base(), 'rechazo', h('10:00:05'));
    expect(del(cerrar(c, 'ahora', h('10:10:00')), 'youtube')).toEqual([{ t: iso('10:00:05'), tipo: 'youtube', texto: 'Rechazó la clave' }]);
  });
});
