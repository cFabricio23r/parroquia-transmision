import { ESTADO_INICIAL, reducir } from '../estado/transmision';
import type { TipoCampos } from '../semana/nucleo';
import { alPanel, alPaso, cerrar, empezar } from './anotador';
import { leerPanelVisto } from './panel';

const TIPOS: TipoCampos[] = [
  {
    clave: 'dominical',
    nombre: 'Misa dominical',
    datos: [],
    rotulos: [
      { id: 'persona', base: 'persona', nombre: 'Celebrante' },
      { id: 'salmo', base: 'salmo', nombre: 'Salmo' },
    ],
  },
];

describe('leerPanelVisto', () => {
  it('lee el tipo, el rótulo y el título', () => {
    const json = JSON.stringify({ tipo: 'dominical', rotulo: 'salmo', rotuloHasta: 5, barraTexto: '  Coro ' });
    expect(leerPanelVisto(json, TIPOS)).toEqual({
      tipo: 'dominical', tipoNombre: 'Misa dominical', rotulo: 'salmo', rotuloNombre: 'Salmo', rotuloHasta: 5, titulo: 'Coro', totalRotulos: 2,
    });
  });

  it('sin rótulo ni título', () => {
    const json = JSON.stringify({ tipo: 'dominical', rotulo: 'ninguno', rotuloHasta: 'x', barraTexto: ' ' });
    expect(leerPanelVisto(json, TIPOS)).toMatchObject({ rotulo: null, rotuloNombre: null, rotuloHasta: 0, titulo: null });
  });

  it('un tipo o un rótulo que no conoce no pasan como texto', () => {
    expect(leerPanelVisto(JSON.stringify({ tipo: 'secreto', rotulo: 'raro' }), TIPOS)).toEqual({
      tipo: 'otra', tipoNombre: 'Transmisión', rotulo: 'raro', rotuloNombre: null, rotuloHasta: 0, titulo: null, totalRotulos: null,
    });
  });

  it('no parte un emoji al recortar el nombre, y un tipo sin nombre es «Transmisión»', () => {
    const con = (nombre: string) => leerPanelVisto('{"tipo":"dominical"}', [{ ...TIPOS[0], nombre }])!.tipoNombre;
    expect(con('a'.repeat(119) + '😀')).toBe('a'.repeat(119));
    expect(con(' ')).toBe('Transmisión');
  });

  it.each(['', '{', 'null', '[]', '"x"', '{"tipo":3}'])('ilegible (%s): null', (j) => {
    expect(leerPanelVisto(j, TIPOS)).toBeNull();
  });

  it('nada secreto ni de las personas llega al reporte', () => {
    const json = JSON.stringify({
      tipo: 'dominical', rotulo: 'ninguno', clave: 'CLAVE-1', servidor: 'rtmps://SERVIDOR-1', celebrante: 'Padre Juan', salmoResp: 'El Señor es mi pastor',
    });
    const p = leerPanelVisto(json, TIPOS)!;
    const ahora = new Date('2026-11-29T10:00:00Z');
    let c = empezar({ id: 'a', parroquiaId: 'p', usuarioId: 'u', transmitio: null, panel: p, respaldo: false, ahora });
    const estado = reducir(reducir(ESTADO_INICIAL, { tipo: 'iniciar' }), { tipo: 'conectado' });
    const ev = { tipo: 'escena', escena: 'camara' } as const;
    c = alPaso(c, estado, ev, reducir(estado, ev), ahora);
    c = alPanel(c, { ...p, rotulo: 'salmo', rotuloNombre: 'Salmo' }, ahora);
    const texto = JSON.stringify(cerrar(c, 'despedida', new Date('2026-11-29T10:01:00Z')));
    for (const x of ['CLAVE-1', 'SERVIDOR-1', 'Padre Juan', 'mi pastor']) expect(texto).not.toContain(x);
  });
});
