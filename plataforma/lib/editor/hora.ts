// La hora del último guardado en la barra del editor: «10:42 a. m.», siempre en hora de El Salvador (UTC−6,
// sin horario de verano). A mano y no con Intl: Node y el navegador escriben distinto el espacio de «a. m.» y
// eso rompería la hidratación.
const DESFASE_MS = -6 * 60 * 60 * 1000;

export function horaDeGuardado(iso: string): string | null {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  const d = new Date(t + DESFASE_MS);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
