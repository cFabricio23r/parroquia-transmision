import { crearTienda, type Tienda } from '../estado/tienda';
import type { Medida } from '../registro/registro';
import type { AlmacenReportes } from './almacen';
import type { PanelVisto } from './panel';
import { crearSeguidor } from './seguir';
import type { EnCurso, Reporte } from './tipos';

const PANEL: PanelVisto = {
  tipo: 'dominical', tipoNombre: 'Misa dominical', rotulo: null, rotuloNombre: null, rotuloHasta: 0, titulo: null, totalRotulos: 6,
};

function armar(opciones: { identidad?: { parroquiaId: string; usuarioId: string; transmitio: string | null } | null; romper?: boolean } = {}) {
  const cursos: EnCurso[] = [];
  const terminados: Reporte[] = [];
  const reloj = { ms: Date.parse('2026-11-29T10:00:00Z') };
  let n = 0;
  const almacen = {
    guardarCurso: jest.fn((c: EnCurso) => {
      if (opciones.romper) throw new Error('x');
      cursos.push(c);
      return Promise.resolve();
    }),
    terminar: jest.fn((r: Reporte) => {
      terminados.push(r);
      return Promise.resolve();
    }),
  };
  const s = crearSeguidor({
    almacen: almacen as unknown as AlmacenReportes,
    identidad: () => (opciones.identidad === undefined ? { parroquiaId: 'p1', usuarioId: 'u1', transmitio: 'Ana' } : opciones.identidad),
    panel: () => PANEL,
    nuevoId: () => 'id' + ++n,
    ahora: () => new Date(reloj.ms),
  });
  const t: Tienda = crearTienda(() => {}, s.alPaso);
  const pasar = (seg: number) => {
    reloj.ms += seg * 1000;
  };
  const alAire = () => {
    t.despachar({ tipo: 'iniciar' });
    t.despachar({ tipo: 'conectado' });
  };
  const terminar = () => {
    t.despachar({ tipo: 'terminar_con_gracias' });
    t.despachar({ tipo: 'terminar_ahora' });
    t.despachar({ tipo: 'terminado' });
  };
  return { s, t, cursos, terminados, almacen, pasar, alAire, terminar };
}

describe('seguidor', () => {
  it('un arranque fallido no deja nada', () => {
    const x = armar();
    x.t.despachar({ tipo: 'iniciar' });
    x.t.despachar({ tipo: 'cortado', mensaje: 'x', motivo: 'clave' });
    expect(x.cursos).toEqual([]);
    expect(x.terminados).toEqual([]);
    expect(x.s.ultimo()).toBeNull();
  });

  it('sin identidad no anota', () => {
    const x = armar({ identidad: null });
    x.alAire();
    x.terminar();
    expect(x.cursos).toEqual([]);
    expect(x.terminados).toEqual([]);
  });

  it('una transmisión entera deja un solo reporte y un guardado por cambio', () => {
    const x = armar();
    x.alAire();
    expect(x.cursos).toHaveLength(1);
    expect(x.s.ultimo()).toEqual({ estado: 'curso' });
    x.t.despachar({ tipo: 'tic' });
    x.s.alReloj();
    expect(x.cursos).toHaveLength(1);
    x.t.despachar({ tipo: 'escena', escena: 'camara' });
    x.s.alPanel({ ...PANEL, rotulo: 'salmo', rotuloNombre: 'Salmo' });
    x.s.alMicrofono(true);
    expect(x.cursos).toHaveLength(4);
    x.pasar(600);
    x.terminar();
    expect(x.terminados).toHaveLength(1);
    expect(x.terminados[0]).toMatchObject({ id: 'id1', parroquiaId: 'p1', resumen: { motivo: 'ahora', duracionSeg: 600, rotulos: { salieron: 1 } } });
    expect(x.s.ultimo()).toEqual({ estado: 'terminado', reporte: x.terminados[0] });
  });

  it('reconectar es el mismo reporte; un corte definitivo lo cierra', () => {
    const x = armar();
    x.alAire();
    x.t.despachar({ tipo: 'reconectando' });
    x.t.despachar({ tipo: 'conectado' });
    x.t.despachar({ tipo: 'reconectando' });
    x.t.despachar({ tipo: 'cortado', mensaje: 'x', motivo: 'agotado' });
    expect(x.terminados).toHaveLength(1);
    expect(x.terminados[0].resumen).toMatchObject({ motivo: 'conexion', cortes: { cuantos: 2 } });
  });

  it('otra transmisión usa otro id', () => {
    const x = armar();
    x.alAire();
    x.terminar();
    x.alAire();
    expect(x.s.ultimo()).toEqual({ estado: 'curso' });
    x.terminar();
    expect(x.terminados.map((r) => r.id)).toEqual(['id1', 'id2']);
  });

  it('la clave de respaldo vale solo para ese arranque', () => {
    const x = armar();
    x.t.despachar({ tipo: 'iniciar' });
    x.s.alRespaldo();
    x.t.despachar({ tipo: 'conectado' });
    x.terminar();
    x.alAire();
    x.terminar();
    expect(x.terminados.map((r) => r.sucesos.some((s) => s.tipo === 'facebook'))).toEqual([true, false]);
  });

  it('fuera de una transmisión nada anota', () => {
    const x = armar();
    x.s.alPanel(PANEL);
    x.s.alMicrofono(true);
    x.s.alReloj();
    x.s.alMedida({} as Medida);
    x.alAire();
    x.terminar();
    x.s.alMicrofono(false);
    expect(x.terminados).toHaveLength(1);
    expect(x.cursos.every((c) => c.id === 'id1')).toBe(true);
  });

  it('si algo lanza, no sale de acá', () => {
    const x = armar({ romper: true });
    x.alAire();
    expect(() => x.s.alPanel({ ...PANEL, titulo: 'x' })).not.toThrow();
    expect(() => x.s.alMedida(null as unknown as Medida)).not.toThrow();
    x.terminar();
    expect(x.terminados).toHaveLength(1);
  });

  it('soltar (limpieza) deja de escribir', () => {
    const x = armar();
    x.alAire();
    const antes = x.cursos.length;
    x.s.soltar();
    x.t.despachar({ tipo: 'escena', escena: 'camara' });
    x.terminar();
    expect(x.cursos).toHaveLength(antes);
    expect(x.terminados).toEqual([]);
    expect(x.s.ultimo()).toBeNull();
  });
});

describe('YouTube (Tarea 7)', () => {
  it('alYoutube anota en el reporte en curso, sin repetir, y fuera del aire no anota', () => {
    const x = armar();
    x.s.alYoutube('conectado');
    x.alAire();
    x.s.alYoutube('conectado');
    x.s.alYoutube('conectado');
    x.s.alYoutube('rechazo');
    x.terminar();
    x.s.alYoutube('perdido');
    expect(x.terminados).toHaveLength(1);
    expect(x.terminados[0].sucesos.filter((s) => s.tipo === 'youtube').map((s) => s.texto)).toEqual(['En vivo', 'Rechazó la clave']);
  });

  it('un aviso de YouTube que llega antes del aire (iniciando) entra al reporte', () => {
    const x = armar();
    x.t.despachar({ tipo: 'iniciar', youtube: true });
    x.t.despachar({ tipo: 'youtube', estado: 'conectado' });
    x.t.despachar({ tipo: 'conectado' });
    x.terminar();
    expect(x.terminados).toHaveLength(1);
    expect(x.terminados[0].sucesos.filter((s) => s.tipo === 'youtube').map((s) => s.texto)).toEqual(['En vivo']);
  });

  it('un rechazo de YouTube antes del aire también entra al reporte', () => {
    const x = armar();
    x.t.despachar({ tipo: 'iniciar', youtube: true });
    x.t.despachar({ tipo: 'youtube', estado: 'rechazo' });
    x.t.despachar({ tipo: 'conectado' });
    x.terminar();
    expect(x.terminados[0].sucesos.filter((s) => s.tipo === 'youtube').map((s) => s.texto)).toEqual(['Rechazó la clave']);
  });

  it('YouTube todavía conectando al salir al aire no anota nada', () => {
    const x = armar();
    x.t.despachar({ tipo: 'iniciar', youtube: true });
    x.t.despachar({ tipo: 'conectado' });
    x.terminar();
    expect(x.terminados[0].sucesos.filter((s) => s.tipo === 'youtube')).toEqual([]);
  });
});
