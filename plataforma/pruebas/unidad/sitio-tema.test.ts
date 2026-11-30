// Modo claro/oscuro de la página de inicio: lo guardado, el cambio y el guion que corre antes de pintar.
import { describe, expect, it } from 'vitest';
import { CLAVE_TEMA, GUION_TEMA, otroTema, temaGuardado } from '../../lib/sitio/tema';

function correr(guardado: string | null | Error) {
  const documento = { documentElement: { dataset: {} as Record<string, string> } };
  const almacen = {
    getItem(clave: string) {
      if (guardado instanceof Error) throw guardado;
      return clave === CLAVE_TEMA ? guardado : null;
    },
  };
  new Function('localStorage', 'document', GUION_TEMA)(almacen, documento);
  return documento.documentElement.dataset;
}

describe('tema del sitio', () => {
  it('solo acepta claro u oscuro como tema guardado', () => {
    expect(temaGuardado('claro')).toBe('claro');
    expect(temaGuardado('oscuro')).toBe('oscuro');
    for (const v of [null, '', 'azul', 'CLARO', '{}']) expect(temaGuardado(v), String(v)).toBeNull();
  });
  it('cambia al otro tema', () => {
    expect(otroTema('claro')).toBe('oscuro');
    expect(otroTema('oscuro')).toBe('claro');
  });
  it('el guion pone el tema guardado antes de pintar', () => {
    expect(GUION_TEMA).toContain(CLAVE_TEMA);
    expect(correr('claro').stTema).toBe('claro');
    expect(correr('oscuro').stTema).toBe('oscuro');
  });
  it('el guion ignora un valor que no es un tema', () => {
    expect(correr('azul').stTema).toBeUndefined();
    expect(correr(null).stTema).toBeUndefined();
  });
  it('el guion no falla si no se puede leer lo guardado', () => {
    expect(() => correr(new Error('SecurityError'))).not.toThrow();
    expect(correr(new Error('SecurityError')).stTema).toBeUndefined();
  });
});
