// Dónde va cada cosa de App, en dp (Tareas 9c y 9i). Sale de App.tsx para poder probarlo.
import type { ZonasSeguras } from '../../modules/transmisor/src/TransmisorModule';
import { M } from '../componentes/tema';
import { rectCompleta } from './zoom';

export type Rect = { left: number; top: number; width: number; height: number };

export type Lugares = {
  vertical: boolean;
  lienzo: Rect;
  barra: Rect;
  vista: Rect;
  /** Parado: la línea «Así se verá» de encima de la tira. Acostado no se usa. */
  etiqueta: Rect;
  /** Lo que va debajo de la vista previa: la tira de escenas, o los botones de Antes de iniciar. */
  tira: Rect;
  /** Parado: el botón de abajo que pasa a horizontal (70 % de la fila). Acostado no se usa. */
  listo: Rect;
  /** Parado: el botón del control de OBS, en la misma fila (30 %). Acostado no se usa. */
  control: Rect;
  /** Parado y plegada: la franja que queda en lugar de la vista previa y las escenas. Si no, mide 0. */
  franja: Rect;
  /** Parado: la tarjeta de las transmisiones de la semana, entre la tira y el panel. Acostado no se usa. */
  semana: Rect;
  panel: Rect;
};

// Preparar, parado (tablero P-preparar: 390×844 dp). La tira va en dos filas de 4 (2026-11-27): con 8 escenas
// en una fila, a 360 dp cada botón quedaba de ~38 dp y «Comunión» o «Producción» se cortaban.
export const TIRA_VERTICAL = { columnas: 4, hueco: 6, filaAlto: 44 } as const;
const V = {
  barraAlto: 56,
  lado: 16,
  arriba: 14,
  etiquetaAlto: 22,
  tiraAlto: 2 * TIRA_VERTICAL.filaAlto + TIRA_VERTICAL.hueco,
  semanaAlto: 54,
  // Una sola fila abajo (2026-12-04): «Gira…» al 70 % y el control de OBS al 30 %.
  filaAlto: 60,
  filaHueco: 8,
  listoParte: 0.7,
  // Plegada: la franja que queda arriba.
  franjaArriba: 8,
  franjaAlto: 48,
  abajo: 14,
  hueco: 12,
} as const;
// Con menos alto que esto, el lugar de la tarjeta de la semana lo cede la vista previa.
const ALTO_FRANJA = 700;
const NADA: Rect = { left: 0, top: 0, width: 0, height: 0 };

// Acostado (tableros P-envivo y P-antes: 844×390 dp).
const LADO = 10;
const BORDE = 8;
export const PANEL_MINIMO = 300;
// Si la vista previa se achicó por el alto, el ancho que sobra es del panel.
export const PANEL_MAXIMO = 460;

const enDieciseisNovenos = (alto: number): number => Math.round((alto * M.vistaAncho) / M.vistaAlto);

/**
 * Dónde va cada cosa, en dp, dentro del lienzo de App (toda la ventana menos las zonas seguras: barra
 * de estado, recorte de la cámara y barra de navegación; nada queda debajo de ellas).
 */
export function armarLugares(anchoVentana: number, altoVentana: number, z: ZonasSeguras, plegado = false): Lugares {
  const ancho = anchoVentana - z.left - z.right;
  const alto = altoVentana - z.top - z.bottom;
  const lienzo: Rect = { left: z.left, top: z.top, width: ancho, height: alto };
  if (altoVentana > anchoVentana) {
    const w = ancho - 2 * V.lado;
    const bajo = alto < ALTO_FRANJA;
    const semanaLugar = V.semanaAlto + V.hueco;
    const vistaAlto = Math.round((w * 9) / 16) - (bajo ? semanaLugar : 0);
    const vistaAncho = bajo ? Math.round((vistaAlto * 16) / 9) : w;
    const barra: Rect = { left: 0, top: 0, width: ancho, height: V.barraAlto };
    const vista: Rect = { left: V.lado + (w - vistaAncho) / 2, top: V.barraAlto + V.arriba, width: vistaAncho, height: vistaAlto };
    const etiqueta: Rect = { left: V.lado, top: vista.top + vistaAlto + 10, width: w, height: V.etiquetaAlto };
    const tira: Rect = { left: V.lado, top: etiqueta.top + V.etiquetaAlto + 4, width: w, height: V.tiraAlto };
    // Abajo de todo, una fila: el botón que pasa a horizontal y, a su derecha, el del control de OBS.
    const filaArriba = alto - V.abajo - V.filaAlto;
    const listoAncho = Math.round((w - V.filaHueco) * V.listoParte);
    const listo: Rect = { left: V.lado, top: filaArriba, width: listoAncho, height: V.filaAlto };
    const control: Rect = { left: V.lado + listoAncho + V.filaHueco, top: filaArriba, width: w - listoAncho - V.filaHueco, height: V.filaAlto };
    const semana: Rect = { left: V.lado, top: tira.top + V.tiraAlto + V.hueco, width: w, height: V.semanaAlto };
    if (plegado) {
      // La vista previa y las escenas le dejan el lugar al panel. La vista sale de la pantalla con su
      // mismo tamaño: achicar la superficie de la cámara la reiniciaría.
      const franja: Rect = { left: V.lado, top: V.barraAlto + V.franjaArriba, width: w, height: V.franjaAlto };
      const arriba = franja.top + franja.height + V.hueco;
      const panel: Rect = { left: V.lado, top: arriba, width: w, height: Math.max(0, filaArriba - V.hueco - arriba) };
      const fuera = -2 * ancho;
      return {
        vertical: true,
        lienzo,
        barra,
        vista: { ...vista, left: fuera },
        etiqueta: { ...etiqueta, left: fuera },
        tira: { ...tira, left: fuera },
        listo,
        control,
        franja,
        semana: { ...semana, left: fuera },
        panel,
      };
    }
    const panelArriba = semana.top + semanaLugar;
    const panel: Rect = { left: V.lado, top: panelArriba, width: w, height: Math.max(0, filaArriba - V.hueco - panelArriba) };
    return { vertical: true, lienzo, barra, vista, etiqueta, tira, listo, control, franja: NADA, semana, panel };
  }
  // Primero el alto: si no entran los 256 dp de la vista previa, se achica en 16:9. Después el ancho: lo que
  // falta lo cede el panel hasta PANEL_MINIMO, y recién entonces se achica más la vista previa.
  const libreAlto = alto - M.barraAlto - 2 * BORDE - M.separacion - M.abajoAlto;
  const libreAncho = ancho - 2 * LADO - M.separacion;
  let vistaAlto = Math.max(0, Math.min(M.vistaAlto, libreAlto));
  let vistaAncho = enDieciseisNovenos(vistaAlto);
  const panelAncho = Math.max(PANEL_MINIMO, Math.min(PANEL_MAXIMO, libreAncho - vistaAncho));
  if (vistaAncho + panelAncho > libreAncho) {
    vistaAncho = Math.max(0, libreAncho - panelAncho);
    vistaAlto = Math.round((vistaAncho * M.vistaAlto) / M.vistaAncho);
  }
  const bloqueAncho = vistaAncho + M.separacion + panelAncho;
  const bloqueAlto = vistaAlto + M.separacion + M.abajoAlto;
  const x = Math.max(LADO, (ancho - bloqueAncho) / 2);
  const y = M.barraAlto + Math.max(BORDE, (alto - M.barraAlto - bloqueAlto) / 2);
  const barra: Rect = { left: 0, top: 0, width: ancho, height: M.barraAlto };
  const vista: Rect = { left: x, top: y, width: vistaAncho, height: vistaAlto };
  const tira: Rect = { left: x, top: y + vistaAlto + M.separacion, width: vistaAncho, height: M.abajoAlto };
  const panel: Rect = { left: x + vistaAncho + M.separacion, top: y, width: panelAncho, height: bloqueAlto };
  return { vertical: false, lienzo, barra, vista, etiqueta: tira, tira, listo: tira, control: tira, franja: NADA, semana: tira, panel };
}

/** Antes de iniciar con los datos a la vista: el panel deja abajo el lugar del botón «Iniciar transmisión». */
export const INICIAR_ALTO = 60;
export const INICIAR_HUECO = 8;
export function panelConBoton(panel: Rect): Rect {
  return { ...panel, height: Math.max(0, panel.height - INICIAR_ALTO - INICIAR_HUECO) };
}

/** Los lugares en pantalla completa: la vista en 16:9 y el panel corrido fuera de la pantalla. */
export function lugaresCompletos(anchoVentana: number, altoVentana: number, z: ZonasSeguras, normales: Lugares): Lugares {
  const ancho = anchoVentana - z.left - z.right;
  const alto = altoVentana - z.top - z.bottom;
  const lienzo: Rect = { left: z.left, top: z.top, width: ancho, height: alto };
  const vista = rectCompleta(ancho, alto);
  // El panel sigue montado y con el mismo tamaño: solo queda fuera de la pantalla.
  const fuera: Rect = { left: anchoVentana + 100, top: 0, width: normales.panel.width, height: normales.panel.height };
  return { ...normales, lienzo, vista, etiqueta: vista, tira: vista, listo: vista, control: vista, semana: vista, panel: fuera, barra: { ...fuera, height: 0 } };
}
