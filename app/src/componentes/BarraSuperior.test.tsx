import { act } from 'react';
import { Dimensions } from 'react-native';
import { createRoot, type TestInstance } from 'test-renderer';

import type { Fase } from '../estado/transmision';
import BarraSuperior from './BarraSuperior';

async function montar(fase: Fase, extra: Partial<React.ComponentProps<typeof BarraSuperior>> = {}) {
  const raiz = createRoot();
  await act(async () => {
    raiz.render(
      <BarraSuperior
        fase={fase}
        segundos={2535}
        cuentaFinal={null}
        mbps={4.2}
        bateria={0.78}
        temperatura={38}
        fps={30}
        parroquia="San José"
        linea="Misa dominical · 9:00 a. m."
        ajustesDisponible
        onAjustes={jest.fn()}
        onTerminar={jest.fn()}
        onCancelar={jest.fn()}
        {...extra}
      />,
    );
  });
  const t: string[] = [];
  const todos: TestInstance[] = [];
  const ir = (n: unknown) => {
    if (typeof n === 'string') t.push(n);
    else if (n && typeof n === 'object' && 'children' in n) {
      todos.push(n as TestInstance);
      (n as TestInstance).children.forEach(ir);
    }
  };
  ir(raiz.container);
  return {
    texto: t.join(' | '),
    boton: (etiqueta: string) => todos.find((i) => i.props?.accessibilityRole === 'button' && i.props.accessibilityLabel === etiqueta),
    etiquetas: todos.map((i) => i.props?.accessibilityLabel).filter(Boolean) as string[],
    vivas: todos.filter((i) => i.props?.accessibilityLiveRegion === 'polite').map((i) => i.children.join('')),
  };
}

// jest-expo arranca con la letra al doble; el caso normal es 1.
const letra = (fontScale: number) => {
  const d = { width: 844, height: 390, scale: 2, fontScale };
  Dimensions.set({ window: d, screen: d });
};

describe('BarraSuperior', () => {
  beforeEach(() => letra(1));

  it('con la letra grande: al aire siguen los datos; reconectando, la pastilla, Facebook y Terminar', async () => {
    letra(1.3);
    const aire = await montar('en_vivo');
    for (const t of ['EN VIVO', '4,2 Mbps', '30 fps', '78 % · 38 °C']) expect(aire.texto).toContain(t);
    expect(aire.etiquetas).toContain('Facebook: al aire');
    const r = await montar('reconectando');
    for (const t of ['RECONECTANDO', '00:42:15', 'En pausa', '78 %']) expect(r.texto).toContain(t);
    expect(r.boton('Terminar la transmisión')).toBeDefined();
  });

  it('mientras espera que se cree el vivo muestra «Preparando Facebook…»; parado, también Cancelar', async () => {
    const onCancelar = jest.fn();
    const { texto, boton } = await montar('iniciando', { onCancelar, ajustesDisponible: false });
    expect(texto).toContain('Empezando…');
    expect(texto).toContain('Preparando Facebook…');
    expect(texto).not.toContain('Conectando con Facebook');
    expect(boton('Cancelar el inicio')).toBeUndefined();
    expect(boton('Ajustes')).toBeDefined();
    const parado = await montar('iniciando', { onCancelar, vertical: true });
    act(() => parado.boton('Cancelar el inicio')?.props.onClick({}));
    expect(onCancelar).toHaveBeenCalledTimes(1);
  });

  it('muestra la parroquia elegida (no una fija) y la transmisión', async () => {
    const { texto } = await montar('preparando');
    expect(texto).toContain('San José');
    expect(texto).toContain('Misa dominical · 9:00 a. m.');
    expect(texto).not.toContain('Inmaculada');
  });

  it('fuera del aire: el estado, la red sin Mbps, la batería y Ajustes', async () => {
    const onAjustes = jest.fn();
    const { texto, boton } = await montar('preparando', { hayRed: true, tipoRed: 'WIFI', onAjustes });
    expect(texto).toContain('Fuera del aire');
    expect(texto).toContain('Wi-Fi');
    expect(texto).not.toContain('Mbps');
    expect(texto).toContain('78 %');
    act(() => boton('Ajustes')?.props.onClick({}));
    expect(onAjustes).toHaveBeenCalledTimes(1);
  });

  it('al aire: estado, reloj, subida, fps, batería, temperatura y Terminar', async () => {
    const onTerminar = jest.fn();
    const { texto, boton, etiquetas } = await montar('en_vivo', { onTerminar });
    for (const t of ['EN VIVO', '00:42:15', '4,2 Mbps', '30 fps', '78 % · 38 °C']) expect(texto).toContain(t);
    expect(etiquetas).toEqual(expect.arrayContaining(['Subida 4,2 Mbps', 'Video 30 fps', 'Batería 78 %, 38 °C', 'Facebook: al aire']));
    act(() => boton('Terminar la transmisión')?.props.onClick({}));
    expect(onTerminar).toHaveBeenCalledTimes(1);
  });

  it('el reloj no está en la región que TalkBack anuncia', async () => {
    const { vivas } = await montar('en_vivo');
    expect(vivas).toEqual(['EN VIVO']);
  });

  it('con pocos fps lo dice también sin color', async () => {
    expect((await montar('en_vivo', { fps: 20 })).etiquetas).toContain('Video 20 fps, bajo');
  });

  it('reconectando: Facebook en pausa y sin inventar datos', async () => {
    const { texto } = await montar('reconectando');
    for (const t of ['RECONECTANDO', 'En pausa', '— Mbps', '— fps', '78 %']) expect(texto).toContain(t);
  });

  it('terminando: la cuenta, y después «TERMINANDO…»', async () => {
    const cuenta = (await montar('terminando', { cuentaFinal: 8 })).texto;
    expect(cuenta).toContain('TERMINA EN');
    expect(cuenta).toContain('8 s');
    expect((await montar('terminando')).texto).toContain('TERMINANDO…');
  });

  it('parado: «Preparar» y la transmisión; y al aire sin girar, el estado y Terminar', async () => {
    expect((await montar('preparando', { vertical: true })).texto).toContain('Preparar · Misa dominical · 9:00 a. m.');
    const aire = await montar('en_vivo', { vertical: true });
    expect(aire.texto).toContain('EN VIVO');
    expect(aire.boton('Terminar la transmisión')).toBeDefined();
  });
});
