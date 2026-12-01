// Patrono y fiesta (plan 3, Tarea 13). Sin React: se prueba sola.
import { MESES } from '../fecha';

/** Días de un mes (1–12). Febrero tiene 29, como `_diasDelMes` de vicaria/parroquia.js. */
export function diasDelMes(mes: number): number {
  return [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1] ?? 31;
}

export const OPCIONES_CUENTA: { valor: number; texto: string }[] = [
  { valor: 9, texto: 'Novena (9 días)' },
  { valor: 30, texto: '30 días antes' },
  { valor: 60, texto: '60 días antes' },
  { valor: 90, texto: '90 días antes' },
  { valor: 366, texto: 'Siempre visible' },
];
export const CUENTA_POR_DEFECTO = 60;

/** Las opciones de «Cuenta regresiva»; un valor que no está (45) se agrega al final y se conserva. */
export function opcionesCuenta(actual: number | undefined): { valor: number; texto: string }[] {
  if (actual === undefined || !Number.isInteger(actual) || OPCIONES_CUENTA.some((o) => o.valor === actual)) return OPCIONES_CUENTA;
  return [...OPCIONES_CUENTA, { valor: actual, texto: `${actual} días antes` }];
}

/** Los días que faltan para la próxima fiesta, contando desde `hoy` ('AAAA-MM-DD'); 0 si es hoy. */
export function diasParaFiesta(dia: number, mes: number, hoy: string): number {
  const [a, m, d] = hoy.split('-').map(Number);
  const desde = Date.UTC(a, m - 1, d);
  const este = Date.UTC(a, mes - 1, dia);
  const proxima = este >= desde ? este : Date.UTC(a + 1, mes - 1, dia);
  return Math.round((proxima - desde) / 86_400_000);
}

/** La ayuda de «Fecha de la fiesta»: qué cuenta la pantalla de Inicio y cuánto falta. */
export function textoCuenta(dia: number, mes: number, cuenta: number, hoy: string): string {
  const fecha = `${dia} de ${MESES[mes - 1]}`;
  const faltan = diasParaFiesta(dia, mes, hoy);
  if (faltan === 0) return `Hoy, ${fecha}, es la fiesta.`;
  const cola = faltan === 1 ? 'Hoy falta 1 día.' : `Hoy faltan ${faltan}.`;
  if (faltan > cuenta) return `La pantalla de Inicio empieza a contar ${cuenta} días antes del ${fecha}. ${cola}`;
  return `La pantalla de Inicio cuenta los días hasta el ${fecha}. ${cola}`;
}

/** Debajo de la vista previa de la portada: desde cuándo sale al aire. La misma regla que `enFiesta` de vicaria/comun.js. */
export function notaPortadaFiesta(fiesta: unknown, hoy: string): string {
  const f = (fiesta ?? {}) as { dia?: unknown; mes?: unknown; cuentaDesdeDias?: unknown };
  if (!Number.isInteger(f.dia) || !Number.isInteger(f.mes) || (f.mes as number) < 1 || (f.mes as number) > 12) {
    return 'Así se verá en tu fiesta. Para que salga, pon la fecha de la fiesta en «Patrono y fiesta».';
  }
  const dia = f.dia as number;
  const mes = f.mes as number;
  const cuenta = Number.isInteger(f.cuentaDesdeDias) && (f.cuentaDesdeDias as number) >= 1 ? (f.cuentaDesdeDias as number) : CUENTA_POR_DEFECTO;
  const faltan = diasParaFiesta(dia, mes, hoy);
  if (faltan <= cuenta) return 'Ya puede salir: la fiesta está dentro de tu cuenta regresiva.';
  return `Así se verá en tu fiesta. Hoy todavía no sale: aparece ${cuenta} días antes del ${dia} de ${MESES[mes - 1]} (faltan ${faltan}). Hasta entonces, en su lugar se ve Inicio sin nada de la fiesta.`;
}

/** Pone el mes y baja el día al último del mes si se pasa (31 de enero → abril: 30). No muta. */
export function cambiarMes<T extends object>(fiesta: T, mes: number): T & { mes: number } {
  const f = { ...fiesta, mes } as T & { mes: number; dia?: unknown };
  if (typeof f.dia === 'number' && f.dia > diasDelMes(mes)) f.dia = diasDelMes(mes);
  return f;
}
