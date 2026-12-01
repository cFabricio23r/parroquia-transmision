import { describe, expect, it } from 'vitest';
import { BLOQUES, GRUPOS_MENU, SECCIONES, seccionesDelMenu, VISTAS_EDITOR, hrefSeccion, seccion, seccionDeBloque, seccionDeRuta, SECCIONES_FUERA_DEL_BORRADOR, sinChipBorrador, usaBorrador, vistaPreviaDeRuta } from '../../lib/editor/secciones';
import { bloqueDeError, limpiarMensaje } from '../../lib/editor/errores';

describe('catálogo de secciones', () => {
  it('tiene las 15 secciones del menú en orden', () => {
    expect(SECCIONES.map((s) => s.texto)).toEqual([
      'Resumen', 'Identidad', 'Patrono y fiesta', 'Pantallas', 'Rótulos y estilo', 'Títulos en cámara', 'Transición', 'Tipos de transmisión',
      'Galería', 'Horarios y redes', 'Avisos fijos', 'Semana', 'App y transmisión', 'Reportes', 'Publicar',
    ]);
  });

  it('el menú va en tres grupos con título; Resumen arriba y «Publicar» fuera (queda en la barra)', () => {
    expect(GRUPOS_MENU.map((g) => g.titulo)).toEqual(['Parroquia', 'En pantalla', 'Cada semana']);
    expect(GRUPOS_MENU.map((g) => g.secciones.map((id) => seccion(id).texto))).toEqual([
      ['Identidad', 'Patrono y fiesta', 'Horarios y redes', 'Avisos fijos'],
      ['Pantallas', 'Rótulos y estilo', 'Títulos en cámara', 'Transición', 'Tipos de transmisión', 'Galería'],
      ['Semana', 'App y transmisión', 'Reportes'],
    ]);
    const menu = seccionesDelMenu();
    expect(menu.map((m) => m.seccion.id)).toEqual([
      'resumen', 'identidad', 'patrono', 'horarios-y-redes', 'avisos', 'pantallas', 'rotulos', 'titulos', 'transicion', 'tipos', 'galeria', 'semana', 'app', 'reportes',
    ]);
    expect(menu[0].grupo).toBeUndefined();
    expect(menu.slice(1, 5).every((m) => m.grupo === 'Parroquia')).toBe(true);
    expect(menu.slice(5, 11).every((m) => m.grupo === 'En pantalla')).toBe(true);
    expect(menu.slice(11).every((m) => m.grupo === 'Cada semana')).toBe(true);
    // Cada sección dice su grupo; Resumen y Publicar no tienen.
    for (const g of GRUPOS_MENU) for (const id of g.secciones) expect(seccion(id).grupo, id).toBe(g.id);
    expect(seccion('resumen').grupo).toBeNull();
    expect(seccion('publicar').grupo).toBeNull();
    // Ninguna sección se pierde: todas menos Publicar están en el menú, una sola vez.
    expect(menu.map((m) => m.seccion.id).sort()).toEqual(
      SECCIONES.filter((s) => s.id !== 'publicar')
        .map((s) => s.id)
        .sort(),
    );
  });
  it('«Publicar» sale del menú pero conserva su sección y su dirección', () => {
    expect(seccion('publicar')).toMatchObject({ texto: 'Publicar', ruta: 'publicar' });
    expect(hrefSeccion('san-jose', 'publicar')).toBe('/editor/p/san-jose/publicar');
    expect(seccionDeRuta('/editor/p/san-jose/publicar', 'san-jose').id).toBe('publicar');
  });

  it('«Transición» edita el borrador (mejora 6): bloque transicion, con punto y la vista previa de la transición', () => {
    expect(usaBorrador('transicion')).toBe(true);
    expect(BLOQUES).toContain('transicion');
    expect(seccion('transicion')).toMatchObject({ bloques: ['transicion'], conPunto: true });
    expect(seccionDeBloque('transicion')).toBe('transicion');
    expect(seccionDeRuta('/editor/p/x/transicion', 'x').id).toBe('transicion');
    expect(vistaPreviaDeRuta('/editor/p/x/transicion', 'x')).toMatchObject({
      vistaPrevia: { pagina: 'transicion', vista: 'logo', titulo: 'Vista previa · Transición' },
      disposicion: 'dos-columnas',
    });
  });

  it('«App y transmisión» va fuera del borrador (3c)', () => {
    expect(seccionDeRuta('/editor/p/san-jose/app-y-transmision', 'san-jose').id).toBe('app');
    expect(usaBorrador('app')).toBe(false);
    expect(usaBorrador('publicar')).toBe(false);
    expect(usaBorrador('avisos')).toBe(true);
  });

  it('«Semana» va fuera del borrador (3b)', () => {
    expect(seccion('semana')).toEqual({ id: 'semana', icono: 'calendar', texto: 'Semana', ruta: 'semana', bloques: [], conPunto: false, vistaPrevia: null, disposicion: 'una-columna', grupo: 'cada-semana' });
    expect(seccionDeRuta('/editor/p/x/semana/fijas', 'x').id).toBe('semana');
    expect(usaBorrador('semana')).toBe(false);
    expect(SECCIONES_FUERA_DEL_BORRADOR).toContain('semana');
  });

  it('«Reportes» va fuera del borrador, última de «Cada semana», sin punto y sin el chip del borrador', () => {
    expect(seccion('reportes')).toEqual({ id: 'reportes', icono: 'chart', texto: 'Reportes', ruta: 'reportes', bloques: [], conPunto: false, vistaPrevia: null, disposicion: 'una-columna', grupo: 'cada-semana' });
    expect(seccionDeRuta('/editor/p/x/reportes/3f0e', 'x').id).toBe('reportes');
    expect(usaBorrador('reportes')).toBe(false);
    expect(sinChipBorrador('/editor/p/x/reportes', 'x')).toBe(true);
    expect(sinChipBorrador('/editor/p/x/reportes/3f0e', 'x')).toBe(true);
    expect(sinChipBorrador('/editor/p/x/reportesx', 'x')).toBe(false);
  });

  it('cada bloque pertenece a exactamente una sección', () => {
    for (const b of BLOQUES) {
      expect(SECCIONES.filter((s) => s.bloques.includes(b)).length, b).toBe(1);
    }
    expect(seccionDeBloque('redes')).toBe('horarios-y-redes');
    expect(seccionDeBloque('fiesta')).toBe('patrono');
    expect(seccionDeBloque('estiloPantallas')).toBe('pantallas');
    expect(BLOQUES).toContain('estiloPantallas');
  });

  it('Títulos en cámara es una sección propia, con la cámara sin rótulo en la vista previa', () => {
    expect(BLOQUES).toContain('titulosCamara');
    expect(seccionDeBloque('titulosCamara')).toBe('titulos');
    expect(seccion('titulos')).toMatchObject({ bloques: ['titulosCamara'], conPunto: true, ruta: 'titulos' });
    expect(vistaPreviaDeRuta('/editor/p/x/titulos', 'x')).toMatchObject({
      vistaPrevia: { pagina: 'rotulos', titulo: 'Vista previa · Cámara', estado: { rotulo: 'ninguno' } },
      disposicion: 'dos-columnas',
    });
  });

  it('encuentra la sección de una ruta', () => {
    expect(seccionDeRuta('/editor/p/san-jose', 'san-jose').id).toBe('resumen');
    expect(seccionDeRuta('/editor/p/san-jose/', 'san-jose').id).toBe('resumen');
    expect(seccionDeRuta('/editor/p/san-jose/identidad', 'san-jose').id).toBe('identidad');
    expect(seccionDeRuta('/editor/p/san-jose/pantallas/inicio', 'san-jose').id).toBe('pantallas');
    expect(seccionDeRuta('/editor/p/san-jose/no-existe', 'san-jose').id).toBe('resumen');
    expect(seccionDeRuta('/otra/cosa', 'san-jose').id).toBe('resumen');
  });

  it('arma el href de cada sección', () => {
    expect(hrefSeccion('san-jose', 'resumen')).toBe('/editor/p/san-jose');
    expect(hrefSeccion('san-jose', 'avisos')).toBe('/editor/p/san-jose/avisos');
  });
});

describe('mensajes de error', () => {
  it('saca el bloque de la ruta del mensaje', () => {
    expect(bloqueDeError('Falta la descripción de la imagen (galeria[2].alt).')).toBe('galeria');
    expect(bloqueDeError('El color principal (colores.principal) debe tener la forma #rrggbb.')).toBe('colores');
    expect(bloqueDeError('La configuración no es un objeto válido.')).toBeNull();
    expect(bloqueDeError('El slug (slug) no coincide con el de la dirección de esta página.')).toBeNull();
  });

  it('salta los paréntesis que no son rutas de un bloque, como «(alt)»', () => {
    expect(bloqueDeError('Falta la descripción (alt) de el logo blanco (logos.blanco).')).toBe('logos');
  });

  it('quita la ruta entre paréntesis', () => {
    expect(limpiarMensaje('Falta el lugar (lugar).')).toBe('Falta el lugar.');
    expect(limpiarMensaje('La fecha de inicio (avisos[0].desde) no puede ser posterior al fin (avisos[0].hasta).')).toBe(
      'La fecha de inicio no puede ser posterior al fin.',
    );
  });

  it('conserva «(alt)», que es parte del texto y no una ruta', () => {
    expect(limpiarMensaje('Falta la descripción (alt) de el logo blanco (logos.blanco).')).toBe(
      'Falta la descripción (alt) de el logo blanco.',
    );
  });
});

describe('vistaPreviaDeRuta (plan 4, Tarea 1)', () => {
  const r = (resto: string) => vistaPreviaDeRuta(`/editor/p/s${resto}`, 's');

  it('la lista de pantallas no tiene vista previa', () => {
    expect(r('/pantallas')).toMatchObject({ vistaPrevia: null, disposicion: 'una-columna' });
    expect(r('/tipos')).toMatchObject({ vistaPrevia: null, disposicion: 'una-columna' });
  });

  it('una pantalla muestra esa pantalla', () => {
    const g = r('/pantallas/gracias');
    expect(g.vistaPrevia).toMatchObject({ pagina: 'pantalla', vista: 'gracias', conSelectorTipo: true });
    expect(g).toMatchObject({ disposicion: 'dos-columnas', anchoFormulario: 520 });
    expect(r('/pantallas/evento').vistaPrevia).toMatchObject({ vista: 'portada', tipoFijo: 'evento', conSelectorTipo: false });
    expect(r('/pantallas/portada').vistaPrevia).toMatchObject({ vista: 'portada', tipoFijo: 'patronal', estado: { fiestaPrueba: true } });
    expect(r('/pantallas/produccion').vistaPrevia).toMatchObject({ pagina: 'produccion' });
    const ev = r('/pantallas/envivo').vistaPrevia;
    expect(ev?.pagina).toBe('rotulos');
    expect(ev?.estado?.mostrarBarra).toBe(true);
  });

  it('una vista que no se ofrece no tiene vista previa', () => {
    expect(r('/pantallas/horarios')).toMatchObject({ vistaPrevia: null, disposicion: 'una-columna' });
    expect(r('/pantallas/nada')).toMatchObject({ vistaPrevia: null });
  });

  it('rótulos muestra el rótulo de persona', () => {
    const ro = r('/rotulos');
    expect(ro.anchoFormulario).toBe(540);
    expect(ro.vistaPrevia).toMatchObject({ pagina: 'rotulos', titulo: 'Vista previa · Celebrante', tipoFijo: 'dominical' });
    expect(ro.vistaPrevia?.estado?.rotulo).toBe('persona');
    expect(ro.vistaPrevia?.estado?.celebrante).toBe('P. Juan Pérez');
  });

  it('editar un tipo muestra Inicio', () => {
    const t = r('/tipos/nuevo');
    expect(t.anchoFormulario).toBe(560);
    expect(t.vistaPrevia).toMatchObject({ pagina: 'pantalla', vista: 'inicio', titulo: 'Vista previa · Inicio', conSelectorTipo: false });
  });

  it('las secciones del plan 3 no cambian', () => {
    expect(r('/identidad')).toEqual({ vistaPrevia: seccion('identidad').vistaPrevia, disposicion: 'dos-columnas', anchoFormulario: 560 });
    expect(r('').vistaPrevia).toBeNull();
    expect(VISTAS_EDITOR).toEqual(['inicio', 'portada', 'evento', 'avisos', 'comunion', 'gracias', 'produccion', 'envivo']);
  });

  it('Comunión: su vista previa es la pantalla de comunion, con selector de tipo', () => {
    expect(r('/pantallas/comunion').vistaPrevia).toMatchObject({ pagina: 'pantalla', vista: 'comunion', conSelectorTipo: true });
  });
});
