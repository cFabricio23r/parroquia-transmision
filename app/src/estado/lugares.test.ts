import { ESCENAS_PREPARAR } from '../componentes/TiraEscenas';
import { armarLugares, lugaresCompletos, panelConBoton, TIRA_VERTICAL } from './lugares';

// Samsung SM-S948B acostado, medido el 2026-11-16 por adb: 2340×1080 px a densidad 420 (891×411 dp),
// barra de botones de 126 px (48 dp) a la derecha y el recorte de la cámara a la izquierda (~40 dp).
const ANCHO = 891;
const ALTO = 411;
const ZONAS = { top: 0, bottom: 0, left: 40, right: 48 };

const SIN = { top: 0, bottom: 0, left: 0, right: 0 };
const abajo = (r: { top: number; height: number }) => r.top + r.height;
const derecha = (r: { left: number; width: number }) => r.left + r.width;

describe('armarLugares acostado (Tarea 9i)', () => {
  it('con recorte y barra a los lados, nada se mete debajo de la barra', () => {
    const l = armarLugares(ANCHO, ALTO, ZONAS);
    expect(l.lienzo.left).toBeGreaterThanOrEqual(ZONAS.left);
    expect(l.lienzo.left + l.lienzo.width).toBeLessThanOrEqual(ANCHO - ZONAS.right);
    expect(l.lienzo.left + derecha(l.panel)).toBeLessThanOrEqual(ANCHO - ZONAS.right);
    expect(l.lienzo.left + derecha(l.barra)).toBeLessThanOrEqual(ANCHO - ZONAS.right);
  });

  it('a 844×390 son las medidas del tablero', () => {
    const l = armarLugares(844, 390, SIN);
    expect(l.barra).toEqual({ left: 0, top: 0, width: 844, height: 52 });
    expect(l.vista).toEqual({ left: 10, top: 60, width: 456, height: 256 });
    expect(l.tira).toEqual({ left: 10, top: 326, width: 456, height: 56 });
    expect(l.panel).toEqual({ left: 476, top: 60, width: 358, height: 322 });
  });

  it('el ancho que falta lo cede el panel; la vista previa queda de 456×256', () => {
    const l = armarLugares(ANCHO, ALTO, ZONAS);
    expect(l.vista.width).toBe(456);
    expect(l.vista.height).toBe(256);
    expect(l.panel.width).toBe(ANCHO - ZONAS.left - ZONAS.right - 456 - 10 - 20);
  });

  it('el ancho que sobra es del panel, hasta 460; después el bloque va centrado', () => {
    const l = armarLugares(ANCHO, ALTO, SIN);
    expect(l.panel.width).toBe(ANCHO - 20 - 10 - 456);
    expect(l.vista.left).toBe(10);
    const ancha = armarLugares(1100, ALTO, SIN);
    expect(ancha.panel.width).toBe(460);
    expect(ancha.vista.left).toBeCloseTo((1100 - 926) / 2);
    expect(l.barra.width).toBe(ANCHO);
  });

  it('el panel no baja de 300: entonces cede la vista previa, en 16:9', () => {
    const l = armarLugares(700, ALTO, ZONAS);
    expect(l.panel.width).toBe(300);
    expect(l.vista.width / l.vista.height).toBeCloseTo(16 / 9, 1);
    expect(derecha(l.panel)).toBeLessThanOrEqual(l.lienzo.width - 10);
  });

  it('a 800×360 no se corta nada: la vista previa se achica en 16:9', () => {
    const l = armarLugares(800, 360, SIN);
    expect(l.vista.height).toBe(226);
    expect(l.vista.width).toBe(403);
    expect(l.panel.width).toBeGreaterThanOrEqual(300);
    expect(derecha(l.panel)).toBeLessThanOrEqual(790);
    expect(abajo(l.tira)).toBeLessThanOrEqual(352);
    expect(abajo(l.panel)).toBe(abajo(l.tira));
  });

  it('con los datos a la vista, el panel deja el lugar del botón de iniciar', () => {
    const l = armarLugares(844, 390, SIN);
    expect(panelConBoton(l.panel)).toEqual({ ...l.panel, height: 254 });
  });
});

describe('lugaresCompletos', () => {
  it('el panel queda fuera de la pantalla con el mismo tamaño, y la vista en 16:9', () => {
    const n = armarLugares(844, 390, SIN);
    const l = lugaresCompletos(844, 390, SIN, n);
    expect(l.panel.left).toBeGreaterThan(844);
    expect([l.panel.width, l.panel.height]).toEqual([n.panel.width, n.panel.height]);
    expect(l.vista.width / l.vista.height).toBeCloseTo(16 / 9, 1);
  });
});

describe('armarLugares parado', () => {
  it('a 390×844 son las medidas del tablero', () => {
    const l = armarLugares(390, 844, { top: 28, bottom: 0, left: 0, right: 0 });
    expect(l.barra).toEqual({ left: 0, top: 0, width: 390, height: 56 });
    expect(l.vista).toEqual({ left: 16, top: 70, width: 358, height: 201 });
    expect(l.tira).toEqual({ left: 16, top: 307, width: 358, height: 94 });
    // Una sola fila abajo: «Gira…» al 70 % y el control de OBS al 30 % (2026-12-04).
    expect(l.listo).toEqual({ left: 16, top: 742, width: 245, height: 60 });
    expect(l.control).toEqual({ left: 269, top: 742, width: 105, height: 60 });
    expect(l.panel).toEqual({ left: 16, top: 479, width: 358, height: 251 });
  });

  it('el botón Listo queda arriba de la barra de abajo', () => {
    const l = armarLugares(411, 891, { top: 32, bottom: 48, left: 0, right: 0 });
    expect(l.vertical).toBe(true);
    expect(l.lienzo.top + l.listo.top + l.listo.height).toBeLessThanOrEqual(891 - 48);
    expect(l.lienzo.top + abajo(l.control)).toBeLessThanOrEqual(891 - 48);
  });
});

describe('armarLugares en vertical: la tira de 8 escenas (Comunión, 2026-11-27)', () => {
  it('a 360 dp entran dos filas de 4 botones de 44 dp o más de alto y de ancho', () => {
    const l = armarLugares(360, 780, { top: 0, bottom: 0, left: 0, right: 0 });
    const { columnas, hueco, filaAlto } = TIRA_VERTICAL;
    expect(columnas).toBe(4);
    expect(filaAlto).toBeGreaterThanOrEqual(44);
    expect(l.tira.height).toBe(2 * filaAlto + hueco);
    expect((l.tira.width - (columnas - 1) * hueco) / columnas).toBeGreaterThanOrEqual(44);
    expect(Math.ceil(ESCENAS_PREPARAR.length / columnas)).toBe(2);
    // El panel de abajo cede ese alto, pero no desaparece.
    expect(l.panel.top).toBeGreaterThanOrEqual(l.tira.top + l.tira.height);
    expect(l.panel.height).toBeGreaterThan(0);
  });
});

describe('la tarjeta de la semana en Preparar', () => {
  it.each([[390, 844], [360, 780], [411, 891], [360, 640]])('a %d×%d va entre la tira y el panel, con 44 dp o más', (w, h) => {
    const l = armarLugares(w, h, SIN);
    expect(l.semana.height).toBeGreaterThanOrEqual(44);
    expect(l.semana.top).toBeGreaterThan(abajo(l.tira));
    expect(l.panel.top).toBeGreaterThan(abajo(l.semana));
    expect(abajo(l.panel)).toBeLessThan(l.listo.top);
  });

  it('en un celular bajo cede la vista previa, en 16:9 y centrada', () => {
    const l = armarLugares(360, 640, SIN);
    expect(l.panel.height).toBeGreaterThanOrEqual(110);
    expect(l.vista.width / l.vista.height).toBeCloseTo(16 / 9, 1);
    expect(l.vista.left + l.vista.width / 2).toBeCloseTo(180, 0);
  });
});

describe('la fila de abajo de Preparar: «Gira…» al 70 % y OBS al 30 %', () => {
  it.each([[390, 844], [360, 780], [411, 891], [360, 640]])('a %d×%d los dos van en una fila de 60 dp, dentro del lienzo', (w, h) => {
    const l = armarLugares(w, h, SIN);
    expect(l.listo.height).toBe(60);
    expect(l.control.height).toBe(60);
    expect(l.control.top).toBe(l.listo.top);
    expect(l.control.left).toBeGreaterThan(derecha(l.listo));
    expect(derecha(l.control)).toBe(w - 16);
    expect(l.listo.width / (l.listo.width + l.control.width)).toBeCloseTo(0.7, 1);
    // El de OBS sigue siendo un blanco cómodo.
    expect(l.control.width).toBeGreaterThanOrEqual(96);
    expect(abajo(l.panel)).toBeLessThan(l.listo.top);
    expect(abajo(l.control)).toBeLessThanOrEqual(l.lienzo.height);
  });

  it('con barra de navegación abajo, no queda tapada', () => {
    const l = armarLugares(360, 640, { top: 24, bottom: 48, left: 0, right: 0 });
    expect(l.lienzo.top + abajo(l.control)).toBeLessThanOrEqual(640 - 48);
  });
});

describe('Preparar plegada: la cámara y las escenas le dejan el lugar al panel', () => {
  it.each([[390, 844], [360, 780], [411, 891], [360, 640]])('a %d×%d queda una franja de 48 dp y el panel hasta la fila de abajo', (w, h) => {
    const abierta = armarLugares(w, h, SIN);
    const l = armarLugares(w, h, SIN, true);
    expect(l.franja).toEqual({ left: 16, top: 64, width: w - 32, height: 48 });
    expect(l.panel.top).toBe(abajo(l.franja) + 12);
    expect(abajo(l.panel)).toBe(abierta.listo.top - 12);
    expect(l.panel.height).toBeGreaterThan(abierta.panel.height + 250);
    expect(l.listo).toEqual(abierta.listo);
    expect(l.control).toEqual(abierta.control);
  });
  it('la vista previa sale de la pantalla sin cambiar de tamaño (la cámara no se reinicia)', () => {
    const abierta = armarLugares(390, 844, SIN);
    const l = armarLugares(390, 844, SIN, true);
    expect(l.vista.width).toBe(abierta.vista.width);
    expect(l.vista.height).toBe(abierta.vista.height);
    expect(derecha(l.vista)).toBeLessThan(0);
  });
  it('desplegada no hay franja', () => {
    expect(armarLugares(390, 844, SIN).franja.height).toBe(0);
  });
  it('acostado no se pliega nada', () => {
    expect(armarLugares(844, 390, SIN, true)).toEqual(armarLugares(844, 390, SIN));
  });
});

describe('el panel de Preparar con el botón de OBS y las barras del sistema', () => {
  it.each([[360, 800], [360, 780], [390, 844], [411, 891]])('a %d×%d con barra de estado y de navegación, el panel conserva 150 dp o más', (w, h) => {
    const l = armarLugares(w, h, { top: 24, bottom: 48, left: 0, right: 0 });
    expect(l.panel.height).toBeGreaterThanOrEqual(150);
    expect(abajo(l.panel)).toBeLessThan(l.listo.top);
  });
});
