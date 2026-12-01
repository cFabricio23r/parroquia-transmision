import { act } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

import { cerrar, empezar } from '../reportes/anotador';
import type { Reporte } from '../reportes/tipos';
import ResumenFinal, { resumenALaVista } from './ResumenFinal';

jest.mock('../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));

const H0 = new Date(2026, 10, 29, 9, 0);
const curso = empezar({ id: 'r1', parroquiaId: 'p1', usuarioId: 'u1', transmitio: 'Ana', panel: null, respaldo: false, ahora: H0 });
const REPORTE: Reporte = cerrar(curso, 'despedida', new Date(H0.getTime() + 4360_000));

async function mostrar(o: { enCola?: boolean; hayRed?: boolean; reporte?: Reporte; trabada?: boolean } = {}) {
  const cola = { hay: o.enCola ?? true, final: null as 'subido' | 'rechazado' | null };
  const oyentes = new Set<() => void>();
  let soltar: () => void = () => {};
  const subir = jest.fn(() => (o.trabada ? new Promise<void>((r) => (soltar = r)) : Promise.resolve()));
  const onListo = jest.fn();
  const raiz = createRoot();
  const pintar = (hayRed: boolean) =>
    act(async () => {
      raiz.render(
        <ResumenFinal
          reporte={o.reporte ?? REPORTE}
          hayRed={hayRed}
          almacen={{
            esperar: async () => {},
            final: () => cola.final,
            leerCola: async () => (cola.hay ? [REPORTE] : []),
            suscribir: (cb) => {
              oyentes.add(cb);
              return () => oyentes.delete(cb);
            },
          }}
          subir={subir}
          onListo={onListo}
        />,
      );
    });
  await pintar(o.hayRed ?? true);
  const texto = () => {
    const t: string[] = [];
    const ir = (n: unknown) => {
      if (typeof n === 'string') t.push(n);
      else if (n && typeof n === 'object' && 'children' in n) (n as TestInstance).children.forEach(ir);
    };
    ir(raiz.container);
    return t.join(' | ');
  };
  const boton = (nombre: string) =>
    raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'button' && i.props.accessibilityLabel === nombre)[0];
  const tocar = (nombre: string) =>
    act(async () => {
      boton(nombre).props.onClick({});
    });
  const salioDeLaCola = (final: 'subido' | 'rechazado' | null = 'subido') =>
    act(async () => {
      cola.hay = false;
      cola.final = final;
      for (const cb of oyentes) cb();
    });
  return { raiz, texto, boton, tocar, subir, onListo, pintar, salioDeLaCola, soltar: () => act(async () => soltar()) };
}

describe('ResumenFinal', () => {
  it('los datos del resumen', async () => {
    const x = await mostrar();
    for (const t of ['Transmisión terminada', '1:12:40', 'Sin cortes', 'Duración', 'Rótulos', 'Señal', 'Batería', '—']) expect(x.texto()).toContain(t);
    expect(x.texto()).not.toContain('Se anotó solo el comienzo.');
  });

  it('recortado se dice', async () => {
    const x = await mostrar({ reporte: { ...REPORTE, resumen: { ...REPORTE.resumen, recortado: true } } });
    expect(x.texto()).toContain('Se anotó solo el comienzo.');
  });

  it('subiendo y después subido', async () => {
    const x = await mostrar({ trabada: true });
    expect(x.texto()).toContain('Subiendo el reporte…');
    expect(x.boton('Intentar ahora')).toBeUndefined();
    await x.salioDeLaCola();
    expect(x.texto()).toContain('Reporte subido');
    await x.soltar();
    expect(x.texto()).toContain('Reporte subido');
    expect(x.boton('Intentar ahora')).toBeUndefined();
  });

  it('fuera de la cola no es «subido»: si la base lo rechazó o no se pudo guardar, lo dice', async () => {
    const x = await mostrar();
    await x.salioDeLaCola('rechazado');
    expect(x.texto()).toContain('La plataforma no aceptó este reporte.');
    expect(x.boton('Intentar ahora')).toBeUndefined();
    const y = await mostrar({ enCola: false });
    expect(y.texto()).not.toContain('Reporte subido');
    expect(y.texto()).toContain('No se pudo subir.');
  });

  it('sin internet: queda guardado, y al volver la red se sube solo', async () => {
    const x = await mostrar({ hayRed: false });
    expect(x.texto()).toContain('Sin internet. El reporte quedó guardado en este celular y se sube solo cuando vuelva la conexión.');
    expect(x.boton('Intentar ahora')).toBeDefined();
    const antes = x.subir.mock.calls.length;
    await x.pintar(true);
    expect(x.subir.mock.calls.length).toBe(antes + 1);
    await x.salioDeLaCola();
    expect(x.texto()).toContain('Reporte subido');
  });

  it('no se pudo: «Intentar ahora» se apaga mientras sube', async () => {
    const x = await mostrar();
    expect(x.texto()).toContain('No se pudo subir. Se intenta de nuevo al abrir la app.');
    let soltar: () => void = () => {};
    x.subir.mockImplementationOnce(() => new Promise<void>((r) => (soltar = r)));
    await x.tocar('Intentar ahora');
    expect(x.texto()).toContain('Subiendo el reporte…');
    const b = x.boton('Intentar ahora');
    expect(b.props.accessibilityState).toMatchObject({ disabled: true });
    await act(async () => soltar());
    expect(x.boton('Intentar ahora').props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('el estado se anuncia, los botones miden 48 o más y «Listo» cierra', async () => {
    const x = await mostrar();
    const vivos = x.raiz.container.queryAll((i: TestInstance) => i.props.accessibilityLiveRegion === 'polite');
    expect(vivos).toHaveLength(1);
    for (const n of ['Listo', 'Intentar ahora']) {
      const altos = [x.boton(n).props.style].flat(9).map((s: { minHeight?: number } | null | false) => (s ? (s.minHeight ?? 0) : 0));
      expect(Math.max(...altos)).toBeGreaterThanOrEqual(48);
    }
    await x.tocar('Listo');
    expect(x.onListo).toHaveBeenCalledTimes(1);
  });
});

describe('cuándo sale', () => {
  const base = { fase: 'terminado' as const, reporte: REPORTE, parroquiaId: 'p1', conPortada: false, enAjustes: false, cerroFb: false };
  it('solo en terminado, sin nada más encima y de esta parroquia', () => {
    expect(resumenALaVista(base)).toBe(true);
    for (const fase of ['preparando', 'iniciando', 'en_vivo', 'reconectando', 'terminando'] as const) expect(resumenALaVista({ ...base, fase })).toBe(false);
    expect(resumenALaVista({ ...base, reporte: null })).toBe(false);
    expect(resumenALaVista({ ...base, parroquiaId: 'p2' })).toBe(false);
    expect(resumenALaVista({ ...base, conPortada: true })).toBe(false);
    expect(resumenALaVista({ ...base, enAjustes: true })).toBe(false);
    expect(resumenALaVista({ ...base, cerroFb: true })).toBe(false);
  });
});
