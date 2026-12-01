// Avisos fijos (plan 3, Tarea 16; Decisiones 15 y 16).
import { describe, expect, it } from 'vitest';
import { avisosQueVencen, clavesDeFilas, erroresAviso, fechaEnPalabras, lugarTrasMover, MAX_AVISOS, mover, moverA, numerar, ordenarAvisos, textoLugar, textoRango, ubicarAviso, vencido } from '../../lib/editor/avisos';

const HOY = '2026-11-14';
const lista3 = [{ texto: 'a', orden: 1 }, { texto: 'b', orden: 2 }, { texto: 'c', orden: 3 }];

describe('avisos fijos', () => {
  it('MAX_AVISOS', () => expect(MAX_AVISOS).toBe(10));
  it('ordenarAvisos: por orden, estable, los sin orden al final', () => {
    expect(ordenarAvisos([{ texto: 'b', orden: 2 }, { texto: 'a', orden: 1 }, { texto: 'c' }]).map((a) => a.texto)).toEqual(['a', 'b', 'c']);
    expect(ordenarAvisos([{ texto: 'x' }, { texto: 'y', orden: 1 }, { texto: 'z' }]).map((a) => a.texto)).toEqual(['y', 'x', 'z']);
    expect(ordenarAvisos([{ texto: 'p', orden: 1 }, { texto: 'q', orden: 1 }]).map((a) => a.texto)).toEqual(['p', 'q']);
  });
  it('numerar y mover', () => {
    expect(numerar([{ texto: 'x' }, { texto: 'y', orden: 9 }]).map((a) => a.orden)).toEqual([1, 2]);
    expect(mover(lista3, 0, -1).map((a) => a.texto)).toEqual(['a', 'b', 'c']);
    expect(mover(lista3, 2, 1).map((a) => a.texto)).toEqual(['a', 'b', 'c']);
    const movida = mover(lista3, 0, 1);
    expect(movida.map((a) => a.texto)).toEqual(['b', 'a', 'c']);
    expect(movida.map((a) => a.orden)).toEqual([1, 2, 3]);
    expect(lista3[0].texto).toBe('a'); // no muta
  });
  it('moverA (arrastrar): el último sobre el primero', () => {
    const r = moverA(lista3, 2, 0);
    expect(r.map((a) => a.texto)).toEqual(['c', 'a', 'b']);
    expect(r.map((a) => a.orden)).toEqual([1, 2, 3]);
  });
  it('textoRango (Decisión 16)', () => {
    expect(textoRango({ texto: 'x', desde: '2026-11-01', hasta: '2027-01-30' }, HOY)).toBe('1 nov – 30 ene 2027');
    expect(textoRango({ texto: 'x', desde: '2026-11-01', hasta: '2026-11-30' }, HOY)).toBe('1 – 30 nov');
    expect(textoRango({ texto: 'x' }, HOY)).toBe('Sin fecha');
    expect(textoRango({ texto: 'x', desde: '2026-12-01', hasta: '2026-12-14' }, HOY)).toBe('1 – 14 dic');
    expect(textoRango({ texto: 'x', desde: '2026-12-01', hasta: '2027-01-30' }, HOY)).toBe('1 dic – 30 ene 2027');
    expect(textoRango({ texto: 'x', desde: '2026-12-01' }, HOY)).toBe('Desde 1 dic');
    expect(textoRango({ texto: 'x', hasta: '2026-11-13' }, HOY)).toBe('Terminó el 13 nov');
    expect(textoRango({ texto: 'x', desde: '2027-02-01', hasta: '2027-02-14' }, HOY)).toBe('1 – 14 feb 2027');
    expect(textoRango({ texto: 'x', hasta: '2026-12-08' }, HOY)).toBe('Hasta 8 dic');
    expect(textoRango({ texto: 'x', desde: '2026-11-07', hasta: HOY }, HOY)).toBe('7 – 14 nov · vence hoy');
    expect(textoRango({ texto: 'x', desde: HOY, hasta: HOY }, HOY)).toBe('14 nov · vence hoy');
  });
  it('avisosQueVencen: los encendidos que vencen hoy y lo que entra mañana', () => {
    const novena = { texto: 'Novena', hasta: HOY };
    expect(avisosQueVencen([novena, { texto: 'Misas', desde: '2026-11-15' }], HOY)).toEqual(['«Novena» vence hoy. Mañana entra «Misas».']);
    expect(avisosQueVencen([novena], HOY)).toEqual(['«Novena» vence hoy.']);
    expect(avisosQueVencen([{ ...novena, activo: false }, { texto: 'Misas' }], HOY)).toEqual([]);
    expect(avisosQueVencen([{ texto: 'Fin', hasta: '2026-12-31' }, { texto: 'Año', desde: '2027-01-01' }], '2026-12-31')).toEqual(['«Fin» vence hoy. Mañana entra «Año».']);
  });
  it('fechaEnPalabras', () => {
    expect(fechaEnPalabras('2026-12-08')).toBe('martes 8 dic 2026');
    expect(fechaEnPalabras('2026-11-29')).toBe('domingo 29 nov 2026');
    expect(fechaEnPalabras('x')).toBe('');
  });
  it('vencido', () => {
    expect(vencido({ texto: 'x', hasta: '2026-11-13' }, HOY)).toBe(true);
    expect(vencido({ texto: 'x', hasta: HOY }, HOY)).toBe(false);
    expect(vencido({ texto: 'x' }, HOY)).toBe(false);
  });
  it('erroresAviso', () => {
    expect(erroresAviso({ texto: '', desde: '2026-12-02', hasta: '2026-12-01' })).toEqual({
      texto: 'Escribe el título.',
      fechas: 'La fecha «Desde» no puede ser después de «Hasta».',
    });
    expect(erroresAviso({ texto: 'x'.repeat(201) })).toEqual({ texto: 'Hasta 200 caracteres.' });
    expect(erroresAviso({ texto: 'Colecta', detalle: 'y'.repeat(201) })).toEqual({ detalle: 'Hasta 200 caracteres.' });
    expect(erroresAviso({ texto: 'Colecta' })).toEqual({});
  });
});

describe('filas de avisos estables al reordenar (ronda final)', () => {
  it('la clave de una fila no depende de su lugar: sigue al aviso al moverlo', () => {
    const lista = [{ texto: 'A' }, { texto: 'B' }, { texto: 'C' }];
    const antes = clavesDeFilas(lista);
    const despues = clavesDeFilas(mover(lista, 0, 1));
    expect(despues).toEqual([antes[1], antes[0], antes[2]]);
  });

  it('dos avisos con el mismo título tienen claves distintas', () => {
    const claves = clavesDeFilas([{ texto: 'Misa' }, { texto: 'Misa' }, { texto: 'Otra' }]);
    expect(new Set(claves).size).toBe(3);
  });

  it('el anuncio dice el lugar nuevo', () => {
    expect(textoLugar('Retiro de jóvenes', 0, 3)).toBe('Retiro de jóvenes, ahora 1.º de 3');
    expect(textoLugar('Colecta', 2, 3)).toBe('Colecta, ahora 3.º de 3');
  });
});

describe('el aviso que se edita sigue siendo el mismo al reordenar (F11, revisión)', () => {
  const lista = ['A', 'B', 'C', 'D', 'E'].map((texto, i) => ({ texto, orden: i + 1 }));

  it('arrastrar otro aviso por encima del editado (editando el 2, de 0 a 3)', () => {
    const nueva = moverA(lista, 0, 3);
    const lugar = lugarTrasMover(2, 0, 3);
    expect(lugar).toBe(1);
    expect(nueva[lugar as number].texto).toBe('C');
  });

  it('para cualquier movimiento, el lugar nuevo apunta al mismo aviso', () => {
    for (let desde = 0; desde < lista.length; desde++)
      for (let hasta = 0; hasta < lista.length; hasta++) {
        const nueva = moverA(lista, desde, hasta);
        for (let e = 0; e < lista.length; e++) expect(nueva[lugarTrasMover(e, desde, hasta) as number].texto).toBe(lista[e].texto);
      }
  });

  it('con «Subir» y «Bajar» también (son movimientos de un lugar)', () => {
    for (let i = 0; i < lista.length; i++)
      for (const delta of [-1, 1] as const) {
        const hasta = Math.min(lista.length - 1, Math.max(0, i + delta));
        const nueva = mover(lista, i, delta);
        for (let e = 0; e < lista.length; e++) expect(nueva[lugarTrasMover(e, i, hasta) as number].texto).toBe(lista[e].texto);
      }
  });

  it('el aviso nuevo sigue siendo nuevo', () => {
    expect(lugarTrasMover('nuevo', 0, 3)).toBe('nuevo');
  });
});

describe('ubicarAviso (F11, fix2): el formulario sigue al aviso por lo que tenía al cargarse, no por el índice', () => {
  const a = { texto: 'Catequesis', detalle: 'Sábados', orden: 1 };
  const b = { texto: 'Colecta', hasta: '2026-12-01', orden: 2 };
  const c = { texto: 'Retiro', orden: 3 };
  const de = (x: { texto: string; detalle?: string; desde?: string; hasta?: string }) => ({
    texto: x.texto,
    detalle: x.detalle ?? '',
    desde: x.desde ?? '',
    hasta: x.hasta ?? '',
  });
  it('si el aviso sigue en su lugar, ese lugar', () => {
    expect(ubicarAviso([a, b, c], de(a), 0)).toBe(0);
  });
  it('si la lista cambió desde afuera y el aviso se movió, su lugar nuevo', () => {
    expect(ubicarAviso([c, b, a], de(a), 0)).toBe(2);
  });
  it('el apagado o el orden no cambian quién es', () => {
    expect(ubicarAviso([{ ...c, orden: 1 }, { ...a, activo: false, orden: 2 }], de(a), 0)).toBe(1);
  });
  it('con dos iguales, el más cercano al lugar de antes', () => {
    expect(ubicarAviso([a, b, a, c], de(a), 3)).toBe(2);
  });
  it('si ya no está (lo borraron o lo cambiaron en otra sesión), null', () => {
    expect(ubicarAviso([b, c], de(a), 0)).toBeNull();
    expect(ubicarAviso([{ ...a, detalle: 'Domingos' }, b], de(a), 0)).toBeNull();
  });
  it('«nuevo» sigue siendo «nuevo»', () => {
    expect(ubicarAviso([a], de(a), 'nuevo')).toBe('nuevo');
  });
});
