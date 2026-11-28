// La transición de OBS armada en el navegador (pantallas más opciones, #3): 120 cuadros de la página de la
// transición (vicaria/transicion.html, que los dibuja con la identidad de la parroquia) se codifican en WebM
// VP9 con transparencia, más el sonido en Opus, con mediabunny. Sin servidor: el archivo se arma y se baja
// en el navegador. VideoEncoder solo existe en páginas seguras (https o localhost) y en Chrome/Edge.

export type VersionTransicion = 'logo' | 'patrono';
/** Segundos que dura la transición (mejora 6). */
export type DuracionTransicion = 1 | 2 | 3;
export interface AjustesTransicion {
  version: VersionTransicion;
  duracion: DuracionTransicion;
}
export interface SonidoTransicion {
  izq: Float32Array;
  der: Float32Array;
}

// Valores exactos de la spec (Restricciones globales del plan).
export const ANCHO_TRANSICION = 1920;
export const ALTO_TRANSICION = 1080;
export const CUADROS_POR_SEGUNDO = 60;
export const DURACIONES_TRANSICION: readonly DuracionTransicion[] = [1, 2, 3];
const DURACION_POR_DEFECTO: DuracionTransicion = 2;
export const FRECUENCIA_SONIDO = 48000;
const BITRATE_VIDEO = 6_000_000;
const BITRATE_SONIDO = 128_000;

/** Las versiones que se pueden armar: la del patrono solo con su imagen (la misma regla que vicaria/transicion.js). */
export function versionesTransicion(borrador: object): VersionTransicion[] {
  const patrono = (borrador as { patrono?: { imagen?: { src?: unknown } } }).patrono;
  const src = patrono?.imagen?.src;
  return typeof src === 'string' && src ? ['logo', 'patrono'] : ['logo'];
}

/** La versión elegida si se puede armar; si no, la del logo. */
export function versionElegida(borrador: object, elegida: VersionTransicion): VersionTransicion {
  return versionesTransicion(borrador).includes(elegida) ? elegida : 'logo';
}

/**
 * La transición elegida en el borrador (bloque `transicion`), con las mismas reglas que ajustesTransicion de
 * vicaria/transicion.js: sin elección o con algo raro, logo y 2 s; el patrono solo con su imagen.
 */
export function transicionDeBorrador(borrador: object): AjustesTransicion {
  const t = (borrador as { transicion?: unknown }).transicion;
  const elegida = (t && typeof t === 'object' ? t : {}) as { version?: unknown; duracion?: unknown };
  const version: VersionTransicion =
    elegida.version === 'patrono' && versionesTransicion(borrador).includes('patrono') ? 'patrono' : 'logo';
  const duracion = (DURACIONES_TRANSICION as readonly unknown[]).includes(elegida.duracion)
    ? (elegida.duracion as DuracionTransicion)
    : DURACION_POR_DEFECTO;
  return { version, duracion };
}

/** Lo que se guarda al tocar una opción: la elección de ahora con ese cambio. */
export function elegirTransicion(borrador: object, cambio: Partial<AjustesTransicion>): AjustesTransicion {
  return { ...transicionDeBorrador(borrador), ...cambio };
}

/** El «Punto de transición» de OBS: la pantalla queda tapada a la mitad de la duración. */
export function puntoTransicionMs(duracion: DuracionTransicion): number {
  return duracion * 500;
}

/** «Transicion_<slug>_Logo.webm» o «Transicion_<slug>_Patrono.webm». */
export function nombreArchivoTransicion(slug: string, version: VersionTransicion): string {
  return `Transicion_${slug}_${version === 'patrono' ? 'Patrono' : 'Logo'}.webm`;
}

/** Si este navegador puede armar VP9 con transparencia de 1920×1080 (sin VideoEncoder, no). */
export async function puedeArmarTransicion(): Promise<boolean> {
  if (typeof (globalThis as { VideoEncoder?: unknown }).VideoEncoder === 'undefined') return false;
  try {
    const { canEncodeVideo } = await import('mediabunny');
    return await canEncodeVideo('vp9', { width: ANCHO_TRANSICION, height: ALTO_TRANSICION, alpha: 'keep' });
  } catch {
    return false;
  }
}

/**
 * Arma el video de `duracion` segundos: `cuadro(t)` dibuja el segundo real `t` y devuelve su canvas (puede ser
 * el de un iframe del mismo origen: cada cuadro se copia a un canvas propio). `sonido` son los dos canales a
 * 48 000 muestras por segundo, de esa misma duración.
 */
export async function armarTransicion(
  cuadro: (t: number) => HTMLCanvasElement,
  sonido: SonidoTransicion,
  duracion: DuracionTransicion,
): Promise<Blob> {
  const { Output, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource } = await import('mediabunny');
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO_TRANSICION;
  lienzo.height = ALTO_TRANSICION;
  const g = lienzo.getContext('2d', { alpha: true });
  if (!g) throw new Error('Este navegador no puede dibujar la transición.');

  const salida = new Output({ format: new WebMOutputFormat(), target: new BufferTarget() });
  const video = new CanvasSource(lienzo, { codec: 'vp9', bitrate: BITRATE_VIDEO, alpha: 'keep', keyFrameInterval: 1 });
  const audio = new AudioBufferSource({ codec: 'opus', bitrate: BITRATE_SONIDO });
  salida.addVideoTrack(video, { frameRate: CUADROS_POR_SEGUNDO });
  salida.addAudioTrack(audio);
  await salida.start();

  const cuadros = CUADROS_POR_SEGUNDO * duracion;
  for (let n = 0; n < cuadros; n++) {
    const t = n / CUADROS_POR_SEGUNDO;
    const origen = cuadro(t);
    g.clearRect(0, 0, ANCHO_TRANSICION, ALTO_TRANSICION);
    g.drawImage(origen, 0, 0, ANCHO_TRANSICION, ALTO_TRANSICION);
    await video.add(t, 1 / CUADROS_POR_SEGUNDO);
  }

  const buffer = new AudioBuffer({ length: sonido.izq.length, numberOfChannels: 2, sampleRate: FRECUENCIA_SONIDO });
  buffer.copyToChannel(new Float32Array(sonido.izq), 0);
  buffer.copyToChannel(new Float32Array(sonido.der), 1);
  await audio.add(buffer);

  await salida.finalize();
  if (!salida.target.buffer) throw new Error('No se pudo armar el video.');
  return new Blob([salida.target.buffer], { type: 'video/webm' });
}
