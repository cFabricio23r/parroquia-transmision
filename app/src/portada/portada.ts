// Qué se ve al abrir la app.
// 1. El splash del sistema (expo-splash-screen): el Visor quieto sobre el fondo oscuro, mientras cargan
//    las fuentes. En Android 12+ ese splash solo admite un ícono centrado sobre un color.
// 2. La portada animada de React (Portada.tsx), encima de la app ya montada: 1,2 s según el guion
//    (TRAMOS) y 0,2 s de salida. Un toque la salta; con «reducir movimiento» se ve fija, sin animación.
// 3. La app, con un fundido. La portada se va cuando la animación terminó (o se tocó) y además el
//    panel ya cargó: si la app no cargó todavía, la portada sigue.
// Nada la traba: pasada la espera máxima se muestra la app aunque falte algo.

export type FasePortada = 'nativo' | 'portada' | 'app';

/** Tope de la espera desde que arranca la app, para que una carga trabada no deje la portada puesta. */
export const ESPERA_MAXIMA_MS = 4000;

/** Lo que dura la animación, con la pausa del final y sin la salida. */
export const DURACION_ANIMACION_MS = 1200;

/** El fundido de salida. En total, 1,4 s. */
export const SALIDA_MS = 200;

/** Un tramo del guion, en ms desde que empieza la animación. */
export interface Tramo {
  desde: number;
  hasta: number;
}

/**
 * El guion (P-splash-storyboard), después del cuadro del sistema:
 * - marca: sube 56 dp y se achica a 0,86;
 * - latido y anillo: el punto rojo late y suelta un anillo;
 * - nombre: sube «Parroquia en Vivo» con fundido;
 * - autoria: «Hecho por…» al pie. Después, una pausa hasta DURACION_ANIMACION_MS.
 */
export const TRAMOS: Record<'marca' | 'latido' | 'anillo' | 'nombre' | 'autoria', Tramo> = {
  marca: { desde: 200, hasta: 600 },
  latido: { desde: 450, hasta: 750 },
  anillo: { desde: 450, hasta: 1050 },
  nombre: { desde: 600, hasta: 900 },
  autoria: { desde: 750, hasta: 1050 },
};

/** Si la animación ya no tiene que esperarse: terminó, se tocó o no hay animación. */
export function animacionTerminada(e: {
  transcurridoMs: number;
  tocada: boolean;
  reducirMovimiento: boolean;
}): boolean {
  return e.reducirMovimiento || e.tocada || e.transcurridoMs >= DURACION_ANIMACION_MS;
}

export function fasePortada(e: {
  fuentesListas: boolean;
  panelCargado: boolean;
  animacionTerminada: boolean;
  vencida: boolean;
}): FasePortada {
  if (e.vencida) return 'app';
  if (!e.fuentesListas) return 'nativo';
  if (!e.panelCargado || !e.animacionTerminada) return 'portada';
  return 'app';
}
