import { describe, expect, it } from 'vitest';
import {
  grupoDe,
  horaConSegundos,
  leerMes,
  leerResumen,
  leerSucesos,
  limitesDeMes,
  mesVecino,
  textoDuracion,
  textoMes,
  textoSenal,
  totales,
  type FilaReporte,
} from '../../lib/reportes-reglas';

const AHORA = new Date('2026-12-01T05:30:00Z'); // todavía 30 de noviembre en El Salvador
const RESUMEN = {
  duracionSeg: 4360,
  motivo: 'despedida',
  recortado: false,
  rotulos: { salieron: 6, total: 6 },
  cortes: { cuantos: 1, segundos: 7 },
  bateria: { inicio: 92, fin: 68, cargo: false },
  tempMax: 38.4,
  mbps: { promedio: 4.2, minimo: 2.1 },
};

describe('mes', () => {
  it('lee el mes; inválido o futuro, el actual de El Salvador', () => {
    expect(leerMes('2026-10', AHORA)).toBe('2026-10');
    for (const malo of ['2026-13', '2026-00', 'x', '', null, undefined, ['2026-10'], '2026-12', '2027-01', '2026-1']) expect(leerMes(malo, AHORA)).toBe('2026-11');
  });
  it('con un reporte de fecha futura (hora mala en el celular) se llega hasta su mes', () => {
    expect(leerMes('2027-03', AHORA, '2027-03')).toBe('2027-03');
    expect(leerMes('2027-04', AHORA, '2027-03')).toBe('2026-11');
    expect(leerMes(null, AHORA, '2027-03')).toBe('2026-11');
    expect(leerMes('2026-11', AHORA, '2026-01')).toBe('2026-11');
  });
  it('límites en UTC-6', () => {
    expect(limitesDeMes('2026-11')).toEqual({ desde: '2026-11-01T06:00:00.000Z', hasta: '2026-12-01T06:00:00.000Z' });
    expect(limitesDeMes('2026-12')).toEqual({ desde: '2026-12-01T06:00:00.000Z', hasta: '2027-01-01T06:00:00.000Z' });
  });
  it('vecinos y nombre', () => {
    expect(mesVecino('2026-12', 1)).toBe('2027-01');
    expect(mesVecino('2026-01', -1)).toBe('2025-12');
    expect(textoMes('2026-11')).toBe('Noviembre de 2026');
  });
});

describe('lectores: nunca lanzan ni confían en el jsonb', () => {
  it('un resumen bueno se lee igual', () => {
    expect(leerResumen(RESUMEN)).toEqual(RESUMEN);
  });
  it('basura: todo queda sin dato', () => {
    const vacio = {
      duracionSeg: null,
      motivo: null,
      recortado: false,
      rotulos: { salieron: null, total: null },
      cortes: { cuantos: null, segundos: null },
      bateria: { inicio: null, fin: null, cargo: null },
      tempMax: null,
      mbps: { promedio: null, minimo: null },
    };
    for (const malo of [null, undefined, 'x', 3, [], [[1]], {}, { rotulos: [], cortes: 'x', bateria: null, mbps: 4 }]) expect(leerResumen(malo)).toEqual(vacio);
    expect(
      leerResumen({ duracionSeg: NaN, motivo: 'otro', recortado: 'sí', rotulos: { salieron: -1, total: '6' }, cortes: { cuantos: Infinity, segundos: -4 }, bateria: { inicio: 400, fin: -2, cargo: 1 }, tempMax: 'x', mbps: { promedio: -1, minimo: {} } }),
    ).toEqual(vacio);
  });
  it('sucesos: descarta lo que no entiende y recorta lo largo', () => {
    expect(leerSucesos(null)).toEqual([]);
    expect(leerSucesos({ 0: 'x' })).toEqual([]);
    expect(
      leerSucesos([
        null,
        'x',
        [[]],
        { t: 'ayer', tipo: 'corte' },
        { t: '2026-11-29T15:00:00Z', tipo: 'comentario', texto: 'x' },
        { t: '2026-11-29T15:00:00Z', tipo: 'toString' },
        { t: '2026-11-29T15:00:00Z', tipo: 'corte', seg: 7.4, texto: 9 },
        { t: '2026-11-29T15:00:01Z', tipo: 'corte', seg: NaN },
        { t: '2026-11-29T15:00:02Z', tipo: 'titulo', texto: 'ñ'.repeat(900), seg: -3 },
      ]),
    ).toEqual([
      { t: '2026-11-29T15:00:00.000Z', tipo: 'corte', texto: null, seg: 7 },
      { t: '2026-11-29T15:00:01.000Z', tipo: 'corte', texto: null, seg: null },
      { t: '2026-11-29T15:00:02.000Z', tipo: 'titulo', texto: 'ñ'.repeat(120), seg: null },
    ]);
    expect(leerSucesos(Array.from({ length: 5000 }, () => ({ t: '2026-11-29T15:00:00Z', tipo: 'escena', texto: 'x' }))).length).toBe(400);
  });
});

describe('textos', () => {
  it('señal', () => {
    const s = (cortes: unknown, motivo = 'despedida') => textoSenal(leerResumen({ ...RESUMEN, cortes, motivo }));
    expect(s({ cuantos: 0, segundos: 0 })).toBe('Sin cortes');
    expect(s({ cuantos: 1, segundos: 7 })).toBe('1 corte');
    expect(s({ cuantos: 2, segundos: 31 })).toBe('2 cortes');
    expect(s({ cuantos: 2, segundos: 31 }, 'conexion')).toBe('Se perdió');
    expect(s({ cuantos: 0, segundos: 0 }, 'corte')).toBe('Se perdió');
    expect(s(null)).toBe('—');
  });
  it('duración y hora de El Salvador', () => {
    expect(textoDuracion(4360)).toBe('1:12:40');
    expect(textoDuracion(760)).toBe('0:12:40');
    expect(textoDuracion(null)).toBe('—');
    expect(horaConSegundos('2026-11-29T15:04:31Z')).toBe('9:04:31 a. m.');
    expect(horaConSegundos('2026-11-29T06:00:05Z')).toBe('12:00:05 a. m.');
    expect(horaConSegundos('x')).toBe('—');
  });
  it('grupos', () => {
    for (const t of ['empezo', 'termino', 'transmision', 'facebook', 'microfono', 'calor', 'bateria'] as const) expect(grupoDe(t)).toBe('app');
    expect(grupoDe('corte')).toBe('senal');
    expect(grupoDe('escena')).toBe('escenas');
    expect(grupoDe('rotulo')).toBe('rotulos');
    expect(grupoDe('titulo')).toBe('titulos');
  });
});

describe('totales', () => {
  const f = (extra: object): FilaReporte => ({
    id: 'x',
    empezo: '2026-11-29T15:00:00Z',
    termino: '2026-11-29T16:00:00Z',
    tipoNombre: 'Misa',
    transmitio: null,
    completo: true,
    resumen: leerResumen({ ...RESUMEN, ...extra }),
  });
  it('suma, promedia y cuenta las que tuvieron cortes o se perdieron', () => {
    expect(totales([])).toEqual({ cuantas: 0, segundos: 0, promedioSeg: null, conCortes: 0 });
    expect(
      totales([
        f({ duracionSeg: 100, cortes: { cuantos: 0, segundos: 0 } }),
        f({ duracionSeg: 301 }),
        f({ duracionSeg: 200, cortes: { cuantos: 0, segundos: 0 }, motivo: 'conexion' }),
      ]),
    ).toEqual({ cuantas: 3, segundos: 601, promedioSeg: 200, conCortes: 2 });
  });
  it('sin duración en el resumen usa las horas', () => {
    expect(totales([f({ duracionSeg: 'x' })]).segundos).toBe(3600);
  });
});
