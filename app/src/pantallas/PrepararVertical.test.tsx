import { act, type ComponentProps } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

import { armarLugares } from '../estado/lugares';
import PrepararVertical from './PrepararVertical';

async function mostrar(extra: Partial<ComponentProps<typeof PrepararVertical>> = {}, alto = 844) {
  const l = armarLugares(390, alto, { top: 0, bottom: 0, left: 0, right: 0 });
  const f = { onEscena: jest.fn(), onListo: jest.fn(), onPrepararOtraVez: jest.fn(), onVerSemana: jest.fn() };
  const raiz = createRoot();
  await act(async () => {
    raiz.render(
      <PrepararVertical
        vista="lista"
        mensaje={null}
        escena="inicio"
        zonaVista={l.vista}
        zonaEtiqueta={l.etiqueta}
        zonaTira={l.tira}
        zonaListo={l.listo}
        zonaSemana={l.semana}
        transmision={{ nombre: 'Hoy, 6:30 p. m. · Santa Misa', detalle: 'Transmisiones de la semana' }}
        {...f}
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
  const boton = (re: RegExp) =>
    raiz.container.queryAll((i: TestInstance) => i.props.accessibilityRole === 'button' && re.test(String(i.props.accessibilityLabel)))[0];
  return { ...f, texto: t.join(' | '), boton };
}

describe('PrepararVertical', () => {
  it('la franja de abajo es el botón que pasa a horizontal', async () => {
    const { texto, boton, onListo } = await mostrar();
    expect(texto).toContain('Gira el celular para transmitir');
    expect(texto).toContain('Lo que falta también lo puedes completar en horizontal.');
    act(() => boton(/^Gira el celular/).props.onClick({}));
    expect(onListo).toHaveBeenCalledTimes(1);
  });

  it('en un celular bajo la franja va sin la segunda línea', async () => {
    expect((await mostrar({}, 640)).texto).not.toContain('Lo que falta');
  });

  it('la tarjeta de la semana dice cuál toca y abre la lista', async () => {
    const { texto, boton, onVerSemana } = await mostrar();
    expect(texto).toContain('Transmisiones de la semana');
    expect(texto).toContain('Hoy, 6:30 p. m. · Santa Misa');
    act(() => boton(/^Transmisiones de la semana: Hoy, 6:30/).props.onClick({}));
    expect(onVerSemana).toHaveBeenCalledTimes(1);
  });

  it('la tira solo cambia lo que se ve, y sin cámara queda apagada', async () => {
    const { texto, boton, onEscena } = await mostrar();
    expect(texto).toContain('AÚN NO TRANSMITES');
    act(() => boton(/^Ver escena Portada$/).props.onClick({}));
    expect(onEscena).toHaveBeenCalledWith('portada');
    expect((await mostrar({ vista: 'preparando' })).boton(/^Ver escena Portada$/).props.accessibilityState.disabled).toBe(true);
  });

  it('sigue el mensaje y, sin cámara, «Reintentar»', async () => {
    const { texto, boton, onPrepararOtraVez } = await mostrar({ vista: 'sin_permiso', mensaje: 'Se cortó.' });
    expect(texto).toContain('Se cortó.');
    expect(texto).toContain('Falta permiso de cámara y micrófono');
    act(() => boton(/preparar la cámara otra vez/).props.onClick({}));
    expect(onPrepararOtraVez).toHaveBeenCalledTimes(1);
  });
});
