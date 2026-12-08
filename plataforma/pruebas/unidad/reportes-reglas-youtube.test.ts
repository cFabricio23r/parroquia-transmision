import { describe, expect, it } from 'vitest';
import { fraseSuceso, grupoDe, leerSucesos } from '../../lib/reportes-reglas';

describe('reporte: eventos de YouTube', () => {
  it('un suceso de tipo youtube sobrevive a la normalización', () => {
    const sucesos = leerSucesos([{ t: '2026-12-08T10:00:00Z', tipo: 'youtube', texto: 'Rechazó la clave' }]);
    expect(sucesos).toHaveLength(1);
    expect(sucesos[0].tipo).toBe('youtube');
  });

  it('youtube va en el grupo app', () => {
    expect(grupoDe('youtube')).toBe('app');
  });

  it('la frase lleva el prefijo YouTube', () => {
    expect(fraseSuceso({ t: '2026-12-08T10:00:00Z', tipo: 'youtube', seg: null, texto: 'Rechazó la clave' })).toBe('YouTube: Rechazó la clave');
  });
});
