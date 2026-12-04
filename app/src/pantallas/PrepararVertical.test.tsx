import { act, type ComponentProps } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

import { armarLugares } from '../estado/lugares';
import PrepararVertical from './PrepararVertical';

async function mostrar(extra: Partial<ComponentProps<typeof PrepararVertical>> = {}, alto = 844) {
  const l = armarLugares(390, alto, { top: 0, bottom: 0, left: 0, right: 0 }, extra.plegado === true);
  const f = { onDesplegar: jest.fn(), onEscena: jest.fn(), onListo: jest.fn(), onPrepararOtraVez: jest.fn(), onVerSemana: jest.fn(), onControlObs: jest.fn() };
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
        zonaControl={l.control}
        zonaSemana={l.semana}
        zonaFranja={l.franja}
        plegado={false}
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
  it('abajo, en la misma fila, está el botón del control de OBS: dice «OBS» y su nombre completo va para el lector', async () => {
    const { texto, boton, onControlObs, onListo } = await mostrar();
    expect(texto).toContain('OBS');
    expect(texto).not.toContain('Cuando se transmite con la computadora');
    const b = boton(/^Controlar OBS de la PC$/);
    const alto = Math.max(...[b.props.style].flat(5).filter(Boolean).map((x: { height?: number }) => x.height ?? 0));
    expect(alto).toBe(60);
    act(() => b.props.onClick({}));
    expect(onControlObs).toHaveBeenCalledTimes(1);
    expect(onListo).not.toHaveBeenCalled();
  });

  it.each(['sin_permiso', 'error', 'preparando'] as const)('el botón del control de OBS está aunque la cámara esté en %s', async (vista) => {
    const { boton, onControlObs } = await mostrar({ vista });
    act(() => boton(/^Controlar OBS de la PC/).props.onClick({}));
    expect(onControlObs).toHaveBeenCalledTimes(1);
  });

  it('el botón grande de abajo pasa a horizontal, en una sola línea', async () => {
    const { texto, boton, onListo } = await mostrar();
    expect(texto).toContain('Gira para transmitir');
    expect(texto).not.toContain('Lo que falta');
    act(() => boton(/^Gira el celular para transmitir$/).props.onClick({}));
    expect(onListo).toHaveBeenCalledTimes(1);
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

  describe('plegada', () => {
    it('queda una franja que dice la escena y la transmisión, y al tocarla se despliega', async () => {
      const { texto, boton, onDesplegar } = await mostrar({ plegado: true, escena: 'portada' });
      expect(texto).toContain('Portada');
      expect(texto).toContain('Hoy, 6:30 p. m. · Santa Misa');
      const b = boton(/^Mostrar la vista previa y las escenas/);
      expect(b.props.accessibilityLabel).toBe('Mostrar la vista previa y las escenas. Se ve: Portada. Hoy, 6:30 p. m. · Santa Misa');
      expect(b.props.accessibilityState).toMatchObject({ expanded: false });
      act(() => b.props.onClick({}));
      expect(onDesplegar).toHaveBeenCalledTimes(1);
    });
    it('no están la tira, la tarjeta de la semana ni «Así se verá»', async () => {
      const { texto, boton } = await mostrar({ plegado: true });
      expect(boton(/^Ver escena /)).toBeUndefined();
      expect(boton(/^Transmisiones de la semana/)).toBeUndefined();
      expect(texto).not.toContain('AÚN NO TRANSMITES');
    });
    it('los dos botones de abajo siguen', async () => {
      const { boton, onListo, onControlObs } = await mostrar({ plegado: true });
      act(() => boton(/^Gira el celular para transmitir$/).props.onClick({}));
      act(() => boton(/^Controlar OBS de la PC$/).props.onClick({}));
      expect(onListo).toHaveBeenCalledTimes(1);
      expect(onControlObs).toHaveBeenCalledTimes(1);
    });
  });
  it('desplegada no hay franja', async () => {
    expect((await mostrar()).boton(/^Mostrar la vista previa/)).toBeUndefined();
  });
});
