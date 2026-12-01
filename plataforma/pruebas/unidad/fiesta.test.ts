// Patrono y fiesta (plan 3, Tarea 13).
import { describe, expect, it } from 'vitest';
import { cambiarMes, CUENTA_POR_DEFECTO, diasDelMes, diasParaFiesta, OPCIONES_CUENTA, notaPortadaFiesta, opcionesCuenta, textoCuenta } from '../../lib/editor/fiesta';

describe('fiesta', () => {
  it('diasDelMes: febrero 29 (como vicaria), abril 30', () => {
    expect(diasDelMes(2)).toBe(29);
    expect(diasDelMes(4)).toBe(30);
    expect(diasDelMes(1)).toBe(31);
  });
  it('opcionesCuenta agrega un valor raro al final y conserva las 5', () => {
    const o = opcionesCuenta(45);
    expect(o).toHaveLength(6);
    expect(o[o.length - 1]).toEqual({ valor: 45, texto: '45 días antes' });
    expect(opcionesCuenta(60)).toHaveLength(5);
    expect(opcionesCuenta(undefined)).toEqual(OPCIONES_CUENTA);
    expect(opcionesCuenta(4.5)).toHaveLength(5);
    expect(OPCIONES_CUENTA[0]).toEqual({ valor: 9, texto: 'Novena (9 días)' });
    expect(CUENTA_POR_DEFECTO).toBe(60);
  });
  it('textoCuenta: qué cuenta Inicio y cuánto falta', () => {
    expect(diasParaFiesta(8, 12, '2026-11-29')).toBe(9);
    expect(diasParaFiesta(8, 12, '2026-12-09')).toBe(364);
    expect(textoCuenta(8, 12, 366, '2026-11-29')).toBe('La pantalla de Inicio cuenta los días hasta el 8 de diciembre. Hoy faltan 9.');
    expect(textoCuenta(8, 12, 9, '2026-12-07')).toBe('La pantalla de Inicio cuenta los días hasta el 8 de diciembre. Hoy falta 1 día.');
    expect(textoCuenta(8, 12, 9, '2026-12-08')).toBe('Hoy, 8 de diciembre, es la fiesta.');
    expect(textoCuenta(8, 12, 9, '2026-11-01')).toBe('La pantalla de Inicio empieza a contar 9 días antes del 8 de diciembre. Hoy faltan 37.');
  });
  it('notaPortadaFiesta: desde cuándo sale la portada', () => {
    expect(notaPortadaFiesta({ dia: 4, mes: 8 }, '2026-12-01')).toBe(
      'Así se verá en tu fiesta. Hoy todavía no sale: aparece 60 días antes del 4 de agosto (faltan 246). Hasta entonces, en su lugar se ve Inicio sin nada de la fiesta.',
    );
    expect(notaPortadaFiesta({ dia: 4, mes: 8, cuentaDesdeDias: 9 }, '2026-07-26')).toBe('Ya puede salir: la fiesta está dentro de tu cuenta regresiva.');
    expect(notaPortadaFiesta({ dia: 8, mes: 12 }, '2026-12-08')).toMatch(/^Ya puede salir/);
    expect(notaPortadaFiesta(undefined, '2026-12-01')).toMatch(/pon la fecha de la fiesta/);
  });
  it('cambiarMes baja el día si se pasa y no muta', () => {
    const f = { dia: 31, mes: 1, lema: 'x' };
    expect(cambiarMes(f, 4)).toEqual({ dia: 30, mes: 4, lema: 'x' });
    expect(f).toEqual({ dia: 31, mes: 1, lema: 'x' });
    expect(cambiarMes({ dia: 10, mes: 1 }, 2)).toEqual({ dia: 10, mes: 2 });
  });
});

describe('notaPatrono (Decisión 19)', () => {
  it('con lema y sin lema', async () => {
    const { notaPatrono } = await import('../../app/editor/p/[slug]/patrono/SeccionPatrono');
    expect(notaPatrono('José, hombre justo y fiel')).toBeNull();
    expect(notaPatrono('')).toBe('Sin lema no aparece la franja de abajo.');
  });
});
