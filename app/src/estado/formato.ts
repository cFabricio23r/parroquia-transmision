// Textos de tiempo y velocidad para las pantallas (TypeScript puro).

const dos = (n: number): string => String(n).padStart(2, '0');

/** Segundos al aire como hh:mm:ss (el reloj de la barra superior). */
export function formatoReloj(segundos: number): string {
  const s = Number.isFinite(segundos) && segundos > 0 ? Math.floor(segundos) : 0;
  return `${dos(Math.floor(s / 3600))}:${dos(Math.floor((s % 3600) / 60))}:${dos(s % 60)}`;
}

/** Mbps de subida con coma decimal, como en el lienzo de diseño. */
export function formatoMbps(mbps: number | null): string {
  if (mbps === null || !Number.isFinite(mbps)) return '— Mbps';
  return `${mbps.toFixed(1).replace('.', ',')} Mbps`;
}

/** «1 h 18 min» para el diálogo de terminar. */
export function formatoDuracion(segundos: number): string {
  const min = Math.floor((Number.isFinite(segundos) && segundos > 0 ? segundos : 0) / 60);
  if (min < 1) return 'menos de 1 min';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

// Por debajo de esto el video se nota entrecortado: el número de la barra se pinta ámbar.
const FPS_BAJO = 25;

/** Cuadros por segundo del video que sale, para la barra superior. */
export function formatoFps(fps: number | null): string {
  if (fps === null || !Number.isFinite(fps)) return '— fps';
  return `${Math.round(fps)} fps`;
}

/** true si los fps se conocen y están por debajo de 25. */
export function fpsBajo(fps: number | null): boolean {
  return fps !== null && Number.isFinite(fps) && fps < FPS_BAJO;
}

/** «09:00» como «9:00 a. m.»; lo que no es una hora, tal cual. */
export function formatoHora(hora: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hora);
  if (!m) return hora;
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** El tipo de red (expo-network) en palabras. Sin Mbps: antes de salir al aire no se miden. */
export function textoRed(hayRed: boolean, tipo: string | null): string {
  if (!hayRed) return 'Sin internet';
  if (tipo === 'WIFI') return 'Wi-Fi';
  if (tipo === 'CELLULAR') return 'Datos del celular';
  if (tipo === 'ETHERNET') return 'Cable de red';
  return 'Conectado';
}

/** «78 %», o null si no se sabe. `nivel` va de 0 a 1. */
export function formatoBateria(nivel: number | null | undefined): string | null {
  return typeof nivel === 'number' && Number.isFinite(nivel) && nivel >= 0 ? `${Math.round(nivel * 100)} %` : null;
}

/** «78 % · 38 °C». Sin ningún dato, null. */
export function textoBateria(nivel: number | null | undefined, temperatura: number | null | undefined): string | null {
  const grados = typeof temperatura === 'number' && Number.isFinite(temperatura) ? `${Math.round(temperatura)} °C` : null;
  return [formatoBateria(nivel), grados].filter((x) => x !== null).join(' · ') || null;
}
