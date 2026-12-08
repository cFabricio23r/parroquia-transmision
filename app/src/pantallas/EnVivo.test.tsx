import { act, type ComponentProps } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

import EnVivo from './EnVivo';

async function mostrar(extra: Partial<ComponentProps<typeof EnVivo>> = {}) {
  const onEscena = jest.fn();
  const raiz = createRoot();
  await act(async () => {
    raiz.render(
      <EnVivo
        fase="en_vivo"
        escena="camara"
        mensaje={null}
        avisos={[]}
        onEscena={onEscena}
        zonaVista={{ left: 10, top: 60, width: 456, height: 256 }}
        zonaTira={{ left: 10, top: 326, width: 456, height: 56 }}
        {...extra}
      />,
    );
  });
  const t: string[] = [];
  const ir = (n: unknown) => {
    if (typeof n === 'string') t.push(n);
    else if (n && typeof n === 'object' && 'children' in n) (n as TestInstance).children.forEach(ir);
  };
  ir(raiz.container);
  const botones = raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'button');
  return { texto: t.join(' | '), botones, onEscena };
}

describe('EnVivo', () => {
  it('muestra todos los avisos, el mensaje y lo de Facebook', async () => {
    const { texto } = await mostrar({
      avisos: [
        { id: 'sin_red', nivel: 'rojo', titulo: 'Sin internet', detalle: 'A' },
        { id: 'calor', nivel: 'ambar', titulo: 'Caliente', detalle: 'B' },
      ],
      mensaje: 'M',
      facebook: { verde: 'En vivo en X', ambar: ['No salió en Y. Avisa al coordinador.'] },
    });
    for (const x of ['Sin internet', 'A', 'Caliente', 'M', 'No salió en Y']) expect(texto).toContain(x);
  });

  it('un aviso solo también se ve', async () => {
    expect((await mostrar({ avisos: [{ id: 'senal', nivel: 'ambar', titulo: 'Señal débil: reconectando…', detalle: 'Sigue sola.' }] })).texto).toContain('Sigue sola.');
  });

  it('en otra escena dice cuál; en Cámara, nada', async () => {
    expect((await mostrar({ escena: 'avisos' })).texto).toContain('ESCENA: AVISOS');
    expect((await mostrar()).texto).not.toContain('ESCENA:');
  });

  it('la tira cambia la escena al aire y queda apagada al terminar', async () => {
    const { botones, onEscena } = await mostrar();
    expect(botones).toHaveLength(8);
    act(() => botones[3].props.onClick({}));
    expect(onEscena).toHaveBeenCalledWith('avisos');
    const fin = await mostrar({ fase: 'terminando' });
    expect(fin.botones.every((b) => b.props.accessibilityState.disabled === true)).toBe(true);
  });

  it('en pantalla completa no hay tira', async () => {
    expect((await mostrar({ completa: true })).botones).toHaveLength(0);
  });
});

describe('EnVivo: con varios avisos', () => {
  const tres = {
    avisos: [
      { id: 'senal' as const, nivel: 'ambar' as const, titulo: 'Señal débil', detalle: 'Detalle uno.' },
      { id: 'calor' as const, nivel: 'rojo' as const, titulo: 'Muy caliente', detalle: 'Detalle dos.' },
    ],
    mensaje: 'M',
    facebook: { verde: 'En vivo en X', ambar: [] },
  };
  it('lo rojo va primero y la línea verde cede su lugar', async () => {
    const { texto } = await mostrar(tres);
    expect(texto.indexOf('Muy caliente')).toBeLessThan(texto.indexOf('Señal débil'));
    expect(texto).not.toContain('En vivo en X');
  });
  it('con tres o más, los ámbar van solo con el título; lo rojo, completo', async () => {
    const { texto } = await mostrar(tres);
    expect(texto).toContain('Detalle dos.');
    expect(texto).not.toContain('Detalle uno.');
  });
});

describe('EnVivo: YouTube', () => {
  it('con rechazo dice «YouTube · clave rechazada»', async () => {
    expect((await mostrar({ youtube: 'rechazo' })).texto).toContain('YouTube · clave rechazada');
  });
  it('con cada estado dice lo suyo', async () => {
    expect((await mostrar({ youtube: 'conectado' })).texto).toContain('YouTube · en vivo');
    expect((await mostrar({ youtube: 'reconectando' })).texto).toContain('YouTube · reconectando…');
    expect((await mostrar({ youtube: 'perdido' })).texto).toContain('YouTube · se perdió');
  });
  it('con null o conectando no se ve nada de YouTube', async () => {
    expect((await mostrar({ youtube: null })).texto).not.toContain('YouTube');
    expect((await mostrar({ youtube: 'conectando' })).texto).not.toContain('YouTube');
    expect((await mostrar()).texto).not.toContain('YouTube');
  });
});
