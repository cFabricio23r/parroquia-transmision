// Los diálogos de la semana piden todos los campos de rótulo del tipo, agrupados por rótulo (mejora 8).
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CamposTransmision, gruposDeCampos, resumenDatos } from '../../app/editor/p/[slug]/semana/CamposTransmision';
import { SEMANA, type TipoCampos } from '../../lib/semana';
import { tiposComunes } from '../../lib/validar';

const nada = () => {};
const tipos = tiposComunes() as TipoCampos[];
const tipo = (clave: string): TipoCampos => {
  const t = tipos.find((x) => x.clave === clave);
  if (!t) throw new Error(`no hay tipo ${clave}`);
  return t;
};
const pintar = (clave: string, datos: Record<string, unknown> = {}) =>
  renderToStaticMarkup(<CamposTransmision tipo={tipo(clave)} datos={datos} onCambiar={nada} />);

describe('gruposDeCampos', () => {
  it('un grupo por rótulo, en el orden del tipo', () => {
    const g = gruposDeCampos(SEMANA.camposDeTipo(tipo('dominical')));
    expect(g.map((x) => x.id)).toEqual(['persona', 'lectura1', 'salmo', 'lectura2', 'evangelio', 'fieles']);
    expect(g[5]?.nombre).toBe('Oración de los fieles');
    expect(g[5]?.campos.map((c) => c.etiqueta)).toEqual(['Título', 'Texto', 'Texto opcional']);
  });
  it('los datos del tipo van primero, en un grupo sin nombre', () => {
    const g = gruposDeCampos(SEMANA.camposDeTipo(tipo('sector')));
    expect(g[0]?.id).toBe('');
    expect(g[0]?.campos.map((c) => c.ruta)).toEqual(['sector', 'lugar']);
    expect(g.slice(1).every((x) => x.id !== '')).toBe(true);
  });
});

describe('CamposTransmision', () => {
  it('un grupo por rótulo de varios campos; el de uno solo lleva su nombre como etiqueta', () => {
    const h = pintar('dominical');
    for (const n of ['Celebrante', 'Salmo', 'Oración de los fieles']) expect(h).toContain(`<legend>${n}</legend>`);
    for (const n of ['1.ª lectura', '2.ª lectura', 'Evangelio']) expect(h).toContain(`>${n}</span>`);
    expect(h.match(/<fieldset/g)).toHaveLength(4); // los 3 de varios campos y Facebook
    expect(h).toContain('>Cargo (opcional)</span>');
    expect(h).toContain('>Salmo (opcional)</span>');
    expect(h).toContain('>Nombre</span>');
    expect(h).toContain('>Texto opcional</span>'); // ya lo dice la etiqueta del panel
    expect(h).toContain('Faltan 5 de 5');
  });
  it('el texto de siempre se ve en gris y cada campo trae su tope', () => {
    const h = pintar('dominical');
    const fieles = h.match(/<input[^>]*id="sem-campo-rotulosTexto-fieles-t"[^>]*>/)?.[0] ?? '';
    expect(fieles).toContain('placeholder="Te rogamos, óyenos"');
    expect(fieles).toContain('maxLength="200"');
    expect(h.match(/<input[^>]*id="sem-campo-celebranteRol"[^>]*>/)?.[0]).toContain('maxLength="80"');
    expect(h).not.toContain('placeholder=""');
  });
  it('una fecha no lleva tope de letras', () => {
    const conFecha = { ...tipo('sector'), datos: ['fecha', 'sector'] } as TipoCampos;
    const campo = SEMANA.camposDeTipo(conFecha).find((c) => c.entrada === 'fecha');
    expect(campo).toBeDefined();
    const h = renderToStaticMarkup(<CamposTransmision tipo={conFecha} datos={{}} onCambiar={nada} />);
    expect(h.match(/<input[^>]*type="date"[^>]*>/)?.[0]).not.toContain('maxLength');
  });
  it('todos los ids son distintos, en todos los tipos', () => {
    for (const t of tipos) {
      const ids = [...pintar(t.clave).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size, t.clave).toBe(ids.length);
    }
  });
  it('marcarFaltas señala cada campo que falta, y solo entonces', () => {
    const h = renderToStaticMarkup(<CamposTransmision tipo={tipo('dominical')} datos={{}} onCambiar={nada} marcarFaltas />);
    expect(h.match(/sem-campo--falta/g)).toHaveLength(5);
    expect(pintar('dominical')).not.toContain('sem-campo--falta');
  });
  it('muestra lo guardado', () => {
    expect(pintar('dominical', { rotulosTexto: { fieles: { t: 'Escúchanos' } } })).toContain('value="Escúchanos"');
  });
});

describe('resumenDatos (tabla de Administrar fijas)', () => {
  it('nombra el rótulo, y entre paréntesis la línea que no es la principal', () => {
    expect(resumenDatos(tipo('horasanta'), { rotulosTexto: { guia: { t: 'Ana' } } })).toBe('Guía: Ana');
    expect(resumenDatos(tipo('dominical'), { celebranteRol: 'DIÁCONO', celebrante: 'P. Juan', salmoNum: 'Salmo 1' })).toBe(
      'Celebrante (Cargo): DIÁCONO · Celebrante: P. Juan · Salmo (Salmo): Salmo 1',
    );
  });
  it('un rótulo de una sola línea va con su nombre, y un dato del tipo con el suyo', () => {
    expect(resumenDatos(tipo('novena'), { rosario: 'Gozosos' })).toBe('Santo Rosario: Gozosos');
    expect(resumenDatos(tipo('sector'), { sector: 'San José' })).toBe('Sector o comunidad: San José');
    expect(resumenDatos(null, { sector: 'x' })).toBe('');
  });
});
