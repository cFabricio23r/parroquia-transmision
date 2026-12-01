// Páginas de «Reportes»: la lista del mes, el detalle y lo que se ve cuando algo falta.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { leerResumen, leerSucesos, type DetalleReporte, type FilaReporte } from '../../lib/reportes-reglas';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock('../../app/editor/p/[slug]/ProveedorBorrador', () => ({ useBorrador: () => ({ borrador: {}, datos: { nombreParroquia: 'Santa Ana' } }) }));

const { ListaReportes } = await import('../../app/editor/p/[slug]/reportes/ListaReportes');
const { DetalleReporte: Detalle } = await import('../../app/editor/p/[slug]/reportes/[id]/DetalleReporte');
const { ReporteNoEncontrado } = await import('../../app/editor/p/[slug]/reportes/[id]/ReporteNoEncontrado');

const fila = (id: string, extra: object = {}, resumen: object = {}): FilaReporte => ({
  id,
  empezo: '2026-11-29T15:00:00Z',
  termino: '2026-11-29T16:12:40Z',
  tipoNombre: 'Misa dominical',
  transmitio: 'Ana',
  completo: true,
  resumen: leerResumen({ duracionSeg: 4360, motivo: 'despedida', cortes: { cuantos: 0, segundos: 0 }, rotulos: { salieron: 6, total: 6 }, bateria: { inicio: 92, fin: 68 }, ...resumen }),
  ...extra,
});
const lista = (p: { mes?: string; filas?: FilaReporte[]; error?: string | null }) =>
  renderToStaticMarkup(<ListaReportes slug="sa" mes={p.mes ?? '2026-11'} tope="2026-12" filas={p.filas ?? []} error={p.error ?? null} />);

describe('lista del mes', () => {
  it('vacía', () => {
    const h = lista({});
    expect(h).toContain('No hay reportes este mes. Cada transmisión hecha con la app deja uno al terminar.');
    expect(h).not.toContain('<table');
  });

  it('con tres: tabla con título y encabezados, y los cuatro datos', () => {
    const h = lista({
      filas: [
        fila('a'),
        fila('b', { transmitio: null }, { cortes: { cuantos: 2, segundos: 31 } }),
        fila('c', {}, { motivo: 'conexion' }),
      ],
    });
    expect(h).toMatch(/<caption[^>]*>Reportes de noviembre de 2026<\/caption>/);
    expect(h.match(/scope="col"/g)).toHaveLength(5);
    expect(h.match(/scope="row"/g)).toHaveLength(3);
    for (const t of ['29 nov · 9:00 a. m.', '1:12:40', 'Sin cortes', '2 cortes', 'Se perdió', '—', 'Ana']) expect(h).toContain(t);
    expect(h).toContain('href="/editor/p/sa/reportes/a"');
    for (const t of ['Transmisiones', 'Horas en vivo', '3 h 38 min', 'Promedio', 'Con cortes']) expect(h).toContain(t);
  });

  it('flechas: la siguiente se apaga en el último mes, sin dejar de recibir el foco', () => {
    const h = lista({});
    expect(h).toMatch(/<a(?=[^>]*href="\/editor\/p\/sa\/reportes\?mes=2026-10")(?=[^>]*aria-label="Mes anterior")/);
    expect(h).toMatch(/<a(?=[^>]*href="\/editor\/p\/sa\/reportes\?mes=2026-12")(?=[^>]*aria-label="Mes siguiente")/);
    const actual = lista({ mes: '2026-12' });
    expect(actual).toMatch(/<a(?=[^>]*role="link")(?=[^>]*aria-disabled="true")(?=[^>]*tabindex="0")(?=[^>]*aria-label="Mes siguiente")/);
    expect(actual).not.toMatch(/<a(?=[^>]*href=)(?=[^>]*aria-label="Mes siguiente")/);
    expect(h.match(/aria-describedby="rep-mes"/g)).toHaveLength(2);
    expect(h).toMatch(/<h2(?=[^>]*id="rep-mes")[^>]*>Noviembre de 2026</);
  });

  it('si no se pudo leer, lo dice y no parece un mes vacío', () => {
    const h = lista({ error: 'No se pudo completar. Intenta de nuevo' });
    expect(h).toContain('role="alert"');
    expect(h).toContain('No se pudo completar. Intenta de nuevo');
    expect(h).not.toContain('No hay reportes este mes');
  });
});

describe('detalle', () => {
  const sucesos = leerSucesos([
    { t: '2026-11-29T15:00:04Z', tipo: 'empezo' },
    { t: '2026-11-29T15:02:31Z', tipo: 'escena', texto: 'Cámara' },
    { t: '2026-11-29T15:12:40Z', tipo: 'rotulo', texto: 'Salmo', seg: 192 },
    { t: '2026-11-29T15:31:18Z', tipo: 'corte', seg: 7 },
    { t: '2026-11-29T15:40:00Z', tipo: 'titulo', texto: '<b>x</b>' },
    { t: '2026-11-29T16:12:40Z', tipo: 'termino', texto: 'con despedida' },
  ]);
  const ver = (extra: object = {}, resumen: object = {}) =>
    renderToStaticMarkup(<Detalle slug="sa" reporte={{ ...fila('a', extra, resumen), sucesos } as DetalleReporte} />);

  it('cabeza, datos y lo que pasó con hora de El Salvador y segundos', () => {
    const h = ver();
    for (const t of ['Misa dominical', 'Domingo 29 de noviembre de 2026', 'transmitió Ana', '1:12:40', '6 de 6', '92 → 68 %', '9:12:40 a. m.', 'Rótulo: Salmo', 'Estuvo 3 min 12 s', 'Se cortó la señal', 'Duró 7 s', 'Terminó la transmisión: con despedida'])
      expect(h).toContain(t);
    expect(h).toContain('href="/editor/p/sa/reportes?mes=2026-11"');
    expect(h).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(h).toContain('Santa Ana');
  });

  it('filtros con su cuenta y su estado', () => {
    const h = ver();
    expect(h).toMatch(/aria-pressed="true"[^>]*>Todo · 6</);
    for (const t of ['Escenas · 1', 'Rótulos · 1', 'Títulos · 1', 'Señal · 1', 'App · 2']) expect(h).toMatch(new RegExp(`aria-pressed="false"[^>]*>${t}<`));
  });

  it('avisos de incompleto y de recortado', () => {
    expect(ver()).not.toContain('La app se cerró');
    expect(ver({ completo: false })).toContain('La app se cerró antes de terminar: puede faltar lo último y la duración puede ser menor que la real.');
    expect(ver({}, { recortado: true })).toContain('Se anotó solo el comienzo.');
  });

  it('imprimir y borrar, con su confirmación', () => {
    const h = ver();
    expect(h).toContain('Imprimir o guardar PDF');
    expect(h).toContain('Borrar reporte');
    expect(h).toContain('Se borra para todos y no se puede recuperar.');
  });

  it('con basura no se rompe', () => {
    const h = renderToStaticMarkup(
      <Detalle slug="sa" reporte={{ ...fila('a', { transmitio: null, empezo: 'x', termino: 'x' }), resumen: leerResumen(null), sucesos: [] }} />,
    );
    expect(h).toContain('—');
    expect(h).toContain('No quedó nada anotado.');
  });

  it('no encontrado, con enlace a la lista', () => {
    const h = renderToStaticMarkup(<ReporteNoEncontrado slug="sa" />);
    expect(h).toContain('No encontramos ese reporte');
    expect(h).toContain('href="/editor/p/sa/reportes"');
  });
});

