// Textos de la página de inicio: lo que dice, y sobre todo lo que no puede decir (spec: ejemplo fijo).
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GALERIA, HORARIO, IMG, NAVEGACION, OFRECE, PASOS, PASOS_DESCARGA, RUTA_ENTRAR } from '../../lib/sitio/contenido';

const carpeta = resolve(__dirname, '..', '..', 'estaticos', 'sitio', 'img');

describe('contenido del sitio', () => {
  it('el horario son las seis transmisiones habituales, sin fechas', () => {
    expect(HORARIO).toHaveLength(6);
    expect(HORARIO.map((h) => h.hora)).toEqual(['6:30 p. m.', '7:15 p. m.', '6:00 a. m.', '9:00 a. m.', '12:00 m.', '5:00 p. m.']);
    expect(HORARIO[1]).toEqual({ dia: 'Jueves', hora: '7:15 p. m.', celebracion: 'Hora Santa' });
  });
  it('la galería tiene seis pantallas con imagen y texto alternativo', () => {
    expect(GALERIA).toHaveLength(6);
    for (const g of GALERIA) {
      expect(g.alt.length, g.img).toBeGreaterThan(10);
      expect(g.img).toMatch(/^[a-z-]+\.jpg$/);
      expect(existsSync(resolve(carpeta, g.img)), g.img).toBe(true);
    }
    expect(GALERIA.map((g) => g.etiqueta)).toEqual([
      'Pantalla · Inicio',
      'Rótulos · sobre la cámara',
      'Pantalla · Avisos',
      'Pantalla · Horarios',
      'Pantalla · Comunión',
      'Pantalla · Gracias',
    ]);
  });
  it('las imágenes de la portada y de los celulares existen', () => {
    for (const f of ['misa-evangelio.jpg', 'misa-evangelio-chica.jpg', 'misa-reposo-chica.jpg', 'compartir.jpg']) {
      expect(existsSync(resolve(carpeta, f)), f).toBe(true);
    }
    expect(IMG('compartir.jpg')).toBe('/sitio/img/compartir.jpg');
  });
  it('tres pasos, cuatro enlaces de navegación y la entrada al editor', () => {
    expect(PASOS).toHaveLength(3);
    expect(NAVEGACION.map((n) => n.href)).toEqual(['#que-ofrece', '#como-funciona', '#vicaria', '#descarga']);
    expect(PASOS_DESCARGA).toHaveLength(3);
    expect(RUTA_ENTRAR).toBe('/editor/entrar');
  });
  it('no dice nada con fecha, con cifras de audiencia ni con voseo', () => {
    const todo = JSON.stringify({ NAVEGACION, HORARIO, GALERIA, OFRECE, PASOS, PASOS_DESCARGA });
    for (const mal of ['viendo', 'noviembre', 'diciembre de 20', 'Adviento', 'San José', 'Parroquia Prueba', 'vos ', 'tenés', 'querés']) {
      expect(todo, mal).not.toContain(mal);
    }
  });
});
