import { act } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

jest.mock('../componentes/useZonas', () => ({ useZonas: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

import ElegirPaginas, { alternar } from './ElegirPaginas';

const EXTRAS = [
  { id: 'e1', nombre: 'Vicaría Ciudad Arce', porDefecto: true },
  { id: 'e2', nombre: 'Sector 3', porDefecto: false },
  { id: 'e3', nombre: 'Sector 5', porDefecto: false },
];

async function mostrar(
  o: {
    elegidas?: string[];
    onCambiar?: (ids: string[]) => void;
    onListo?: () => void;
    textos?: { titulo: string; descripcion: string };
    onCambiarTextos?: (t: { titulo: string; descripcion: string }) => void;
    onCerrar?: () => void;
  } = {},
) {
  const raiz = createRoot();
  const onCambiar = o.onCambiar ?? jest.fn();
  const onListo = o.onListo ?? jest.fn();
  const onCambiarTextos = o.onCambiarTextos ?? jest.fn();
  await act(async () => {
    raiz.render(
      <ElegirPaginas
        visible
        principal={{ id: 'p1', nombre: 'Parroquia Ciudad Arce' }}
        extras={EXTRAS}
        elegidas={o.elegidas ?? ['e1']}
        onCambiar={onCambiar}
        onListo={onListo}
        textos={o.textos ?? { titulo: 'Misa dominical · Inmaculada', descripcion: '' }}
        onCambiarTextos={onCambiarTextos}
        onCerrar={o.onCerrar ?? jest.fn()}
      />,
    );
  });
  const casillas = () => raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'checkbox');
  const textos = () => {
    const t: string[] = [];
    const ir = (n: unknown) => {
      if (typeof n === 'string') t.push(n);
      else if (n && typeof n === 'object' && 'children' in n) (n as TestInstance).children.forEach(ir);
    };
    ir(raiz.container);
    return t.join(' | ');
  };
  const porEtiqueta = (l: string) => raiz.container.queryAll((i: TestInstance) => i.props.accessibilityLabel === l)[0];
  const campo = (l: string) =>
    raiz.container.queryAll((i: TestInstance) => i.props.accessibilityLabel === l && typeof i.props.onChangeText === 'function')[0];
  const tocar = (l: string) =>
    act(async () => {
      porEtiqueta(l).props.onClick({});
    });
  return { raiz, casillas, textos, porEtiqueta, campo, tocar };
}

describe('alternar', () => {
  it('suma la que no estaba, quita la que estaba y no toca la lista de entrada', () => {
    const antes = ['e1'];
    expect(alternar(antes, 'e2')).toEqual(['e1', 'e2']);
    expect(alternar(['e1', 'e2'], 'e1')).toEqual(['e2']);
    expect(antes).toEqual(['e1']);
  });
});

describe('ElegirPaginas', () => {
  it('muestra los textos del lienzo y la principal sin casilla', async () => {
    const { casillas, textos } = await mostrar();
    const t = textos();
    expect(t).toContain('Dónde sale en Facebook');
    expect(t).toContain('PÁGINA PRINCIPAL');
    expect(t).toContain('Parroquia Ciudad Arce');
    expect(t).toContain('Se cambia en el editor web, en «App y transmisión».');
    expect(t).toContain('TAMBIÉN MOSTRAR EN');
    expect(t).toContain('Listo');
    // Una casilla por extra, ninguna para la principal.
    expect(casillas()).toHaveLength(EXTRAS.length);
    expect(t).toContain('Marcada por defecto');
  });

  it('cada casilla es un checkbox con su estado marcado', async () => {
    const { casillas } = await mostrar({ elegidas: ['e1', 'e3'] });
    expect(casillas().map((c) => c.props.accessibilityState)).toEqual([{ checked: true }, { checked: false }, { checked: true }]);
    expect(casillas().map((c) => c.props.accessibilityLabel)).toEqual(['Vicaría Ciudad Arce', 'Sector 3', 'Sector 5']);
  });

  it('tocar una casilla cambia la elección', async () => {
    const onCambiar = jest.fn();
    const { casillas } = await mostrar({ elegidas: ['e1'], onCambiar });
    await act(async () => {
      casillas()[1].props.onClick({});
    });
    expect(onCambiar).toHaveBeenLastCalledWith(['e1', 'e2']);
    await act(async () => {
      casillas()[0].props.onClick({});
    });
    expect(onCambiar).toHaveBeenLastCalledWith([]);
  });

  it('«Listo» cierra la hoja', async () => {
    const onListo = jest.fn();
    const { raiz } = await mostrar({ onListo });
    const listo = raiz.container.queryAll((i: TestInstance) => i.props.accessibilityLabel === 'Listo')[0];
    await act(async () => {
      listo.props.onClick({});
    });
    expect(onListo).toHaveBeenCalledTimes(1);
  });

  it('muestra el título y la descripción; sin descripción dice «Sin descripción»', async () => {
    const con = await mostrar({ textos: { titulo: 'Alborada Sector 8', descripcion: 'Mañanitas y rosario' } });
    expect(con.textos()).toContain('TÍTULO EN FACEBOOK');
    expect(con.textos()).toContain('Alborada Sector 8');
    expect(con.textos()).toContain('DESCRIPCIÓN');
    expect(con.textos()).toContain('Mañanitas y rosario');
    expect(con.textos()).toContain('Los cambios valen solo para esta transmisión.');
    const sin = await mostrar();
    expect(sin.textos()).toContain('Sin descripción');
  });

  it('cada «Cambiar» abre su campo con su tope y «Listo» lo devuelve tal cual', async () => {
    const onCambiarTextos = jest.fn();
    const { porEtiqueta, campo, tocar } = await mostrar({ textos: { titulo: 'Misa', descripcion: 'Hola' }, onCambiarTextos });
    await tocar('Cambiar el título');
    expect(campo('Título').props.value).toBe('Misa');
    expect(campo('Título').props.maxLength).toBe(254);
    expect(campo('Descripción')).toBeUndefined();
    await act(async () => {
      campo('Título').props.onChangeText(' Misa nueva ');
    });
    await tocar('Listo con el título');
    expect(onCambiarTextos).toHaveBeenLastCalledWith({ titulo: ' Misa nueva ', descripcion: 'Hola' });
    expect(porEtiqueta('Cambiar el título')).toBeDefined();

    await tocar('Cambiar la descripción');
    expect(campo('Descripción').props.value).toBe('Hola');
    expect(campo('Descripción').props.maxLength).toBe(1000);
    await act(async () => {
      campo('Descripción').props.onChangeText('');
    });
    await tocar('Listo con la descripción');
    expect(onCambiarTextos).toHaveBeenLastCalledWith({ titulo: 'Misa', descripcion: '' });
  });

  it('pasar de un campo al otro guarda el primero; abrir y cerrar sin escribir no cambia nada', async () => {
    const onCambiarTextos = jest.fn();
    const { campo, tocar } = await mostrar({ textos: { titulo: 'Misa', descripcion: 'Hola' }, onCambiarTextos });
    await tocar('Cambiar la descripción');
    await tocar('Listo con la descripción');
    expect(onCambiarTextos).not.toHaveBeenCalled();
    await tocar('Cambiar el título');
    await act(async () => {
      campo('Título').props.onChangeText('Rosario');
    });
    await tocar('Cambiar la descripción');
    expect(onCambiarTextos).toHaveBeenCalledWith({ titulo: 'Rosario', descripcion: 'Hola' });
    expect(campo('Descripción').props.value).toBe('Hola');
  });

  it('las páginas y los textos se desplazan; «Listo» queda fuera, siempre a la vista', async () => {
    const { raiz, porEtiqueta } = await mostrar();
    const listas = raiz.container.queryAll((i: TestInstance) => /ScrollView/.test(String(i.type)));
    expect(listas).toHaveLength(1);
    expect(listas[0].queryAll((i: TestInstance) => i.props.accessibilityRole === 'checkbox')).toHaveLength(EXTRAS.length);
    expect(listas[0].queryAll((i: TestInstance) => i.props.accessibilityLabel === 'Cambiar el título')).not.toHaveLength(0);
    expect(porEtiqueta('Listo')).toBeDefined();
    expect(listas[0].queryAll((i: TestInstance) => i.props.accessibilityLabel === 'Listo')).toHaveLength(0);
  });

  it.each(['Listo', 'Cerrar'])('«%s» de la hoja guarda lo que se estaba editando', async (boton) => {
    const onCambiarTextos = jest.fn();
    const onListo = jest.fn();
    const onCerrar = jest.fn();
    const { campo, tocar } = await mostrar({ textos: { titulo: 'Misa', descripcion: '' }, onCambiarTextos, onListo, onCerrar });
    await tocar('Cambiar el título');
    await act(async () => {
      campo('Título').props.onChangeText('Misa patronal');
    });
    await tocar(boton);
    expect(onCambiarTextos).toHaveBeenCalledWith({ titulo: 'Misa patronal', descripcion: '' });
    expect(onListo).toHaveBeenCalledTimes(boton === 'Listo' ? 1 : 0);
    expect(onCerrar).toHaveBeenCalledTimes(boton === 'Cerrar' ? 1 : 0);
  });

  it('las zonas para tocar miden 44 px o más', async () => {
    const { casillas, porEtiqueta } = await mostrar();
    const alto = (i: TestInstance) => {
      const e = ([] as unknown[]).concat(i.props.style).flat(Infinity).filter(Boolean) as { minHeight?: number }[];
      return Math.max(...e.map((s) => s.minHeight ?? 0));
    };
    const botones = ['Listo', 'Cerrar', 'Cambiar el título', 'Cambiar la descripción'].map(porEtiqueta);
    for (const c of [...casillas(), ...botones]) expect(alto(c)).toBeGreaterThanOrEqual(44);
  });
});
