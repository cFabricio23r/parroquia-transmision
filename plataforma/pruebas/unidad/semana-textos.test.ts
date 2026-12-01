import { describe, expect, it } from 'vitest';
import { AVISO_TIPO_EDITOR, cambiadoDesdeApp, diaDeSerie, diasSerie, etiquetaAccion, horaDoce, rangoSemana, textoConteo, textoFaltas, textoHora, tituloFacebook, tituloItem } from '../../lib/editor/semana-textos';
import type { ItemSemana } from '../../lib/semana';

const item: ItemSemana = {
  clave: 'fija:x:2026-11-19', fecha: '2026-11-19', hora: '18:00', tipo: 'horasanta', datos: {},
  origen: 'fija', fijaId: 'x', serieId: null, serie: null, diaSemanaFija: 4,
  id: null, saltada: false, editada: false, actualizadoEn: '2026-11-14T00:42:00Z', actualizadoDesde: 'app',
};

describe('textos de la semana', () => {
  it('rangoSemana', () => {
    expect(rangoSemana('2026-11-16')).toBe('16 – 22 de noviembre de 2026');
    expect(rangoSemana('2026-11-30')).toBe('30 de noviembre – 6 de diciembre de 2026');
    expect(rangoSemana('2026-12-28')).toBe('28 de diciembre de 2026 – 3 de enero de 2027');
  });

  it('cambiadoDesdeApp', () => {
    expect(cambiadoDesdeApp(item)).toBe('Cambiado desde la app el 13 nov, 18:42');
    expect(cambiadoDesdeApp({ ...item, actualizadoDesde: 'web' })).toBeNull();
  });

  it('la hora va como se dice', () => {
    expect(horaDoce('18:00')).toEqual({ hora: '6:00', periodo: 'p. m.' });
    expect(textoHora('00:30')).toBe('12:30 a. m.');
    expect(textoHora('12:05')).toBe('12:05 p. m.');
  });

  it('el día, el título y los conteos', () => {
    expect(tituloItem(item, 'Hora Santa')).toBe('Hora Santa');
    expect(textoFaltas(0)).toBe('Listo');
    expect(textoFaltas(1)).toBe('Falta 1 texto');
    expect(textoFaltas(3)).toBe('Faltan 3 textos');
    expect(textoConteo(1)).toBe('1 transmisión');
    expect(textoConteo(7)).toBe('7 transmisiones');
  });

  it('el título que sale en Facebook: el propio o el de siempre', () => {
    expect(tituloFacebook({}, 'Hora Santa', 'Parroquia X')).toBe('Hora Santa · Parroquia X');
    expect(tituloFacebook({ facebook: { titulo: 'Adoración' } }, 'Hora Santa', 'Parroquia X')).toBe('Adoración');
  });

  it('los días de una serie', () => {
    const serie = { inicio: '2026-11-29', dias: 9 };
    expect(diasSerie(serie)).toBe('29 nov – 7 dic · 9 días');
    expect(diaDeSerie(serie, '2026-11-30')).toBe(2);
    expect(diaDeSerie(serie, '2026-12-08')).toBeNull();
  });

  it('etiquetaAccion', () => {
    expect(etiquetaAccion('Editar', item, 'Hora Santa')).toBe('Editar el jueves 19, 6:00 p. m., Hora Santa');
    expect(AVISO_TIPO_EDITOR).toBe('Este tipo ya no está en la parroquia. Cámbialo.');
  });
});
